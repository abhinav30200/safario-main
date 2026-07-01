# ==========================================================
# SAFARIO FRONTEND AWS DEPLOYMENT SCRIPT
# Uses AWS CLI to host on S3 and distribute via CloudFront
# ==========================================================

$ErrorActionPreference = 'Stop'

# Configuration
$Region = 'us-east-1'
# Bucket name must be globally unique
$UniqueId = [Guid]::NewGuid().ToString().Split('-')[0]
$BucketName = 'safario-frontend-' + $UniqueId

Write-Host '📦 1/4 Compiling React frontend (npm run build)...' -ForegroundColor Cyan
Set-Location -Path 'frontend-react'
npm install
npm run build
Set-Location -Path '..'

Write-Host '🪣 2/4 Creating S3 Bucket for Static Website hosting...' -ForegroundColor Cyan
aws s3api create-bucket --bucket $BucketName --region $Region

# Enable public access block settings (allow public policies)
aws s3api put-public-access-block `
    --bucket $BucketName `
    --public-access-block-configuration 'BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false'

# Configure S3 as static website using a temp file to avoid Windows quoting errors
$WebConfig = '{
    "IndexDocument": { "Suffix": "index.html" },
    "ErrorDocument": { "Key": "index.html" }
}'
$WebConfigPath = 'website-config.json'
$WebConfig | Out-File -FilePath $WebConfigPath -Encoding ascii
aws s3api put-bucket-website --bucket $BucketName --website-configuration file://$WebConfigPath
Remove-Item $WebConfigPath

# Create public read bucket policy
$BucketPolicy = '{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::' + $BucketName + '/*"
        }
    ]
}'
$PolicyPath = 'bucket-policy.json'
$BucketPolicy | Out-File -FilePath $PolicyPath -Encoding ascii
aws s3api put-bucket-policy --bucket $BucketName --policy file://$PolicyPath
Remove-Item $PolicyPath

Write-Host '🚀 3/4 Syncing files to S3 bucket...' -ForegroundColor Cyan
aws s3 sync frontend-react/dist s3://$BucketName/ --delete

Write-Host '🌐 4/4 Creating CloudFront CDN Distribution...' -ForegroundColor Cyan
$S3Endpoint = $BucketName + '.s3-website-' + $Region + '.amazonaws.com'

# Build CF config using HashTable and ConvertTo-Json to guarantee valid JSON formatting
$CfConfigObj = @{
    CallerReference = $UniqueId
    Comment = 'Safario Frontend CDN'
    Enabled = $true
    Origins = @{
        Quantity = 1
        Items = @(
            @{
                Id = 'S3-Website'
                DomainName = $S3Endpoint
                CustomOriginConfig = @{
                    HTTPPort = 80
                    HTTPSPort = 443
                    OriginProtocolPolicy = 'http-only'
                }
            }
        )
    }
    DefaultCacheBehavior = @{
        TargetOriginId = 'S3-Website'
        ViewerProtocolPolicy = 'redirect-to-https'
        MinTTL = 0
        DefaultTTL = 86400
        MaxTTL = 31536000
        ForwardedValues = @{
            QueryString = $false
            Cookies = @{ Forward = 'none' }
            Headers = @{ Quantity = 0 }
        }
    }
}

$CfConfigJson = $CfConfigObj | ConvertTo-Json -Depth 10
$CfConfigPath = 'cf-config.json'
$CfConfigJson | Out-File -FilePath $CfConfigPath -Encoding ascii

$CfDist = aws cloudfront create-distribution --distribution-config file://$CfConfigPath --query 'Distribution.DomainName' --output text
Remove-Item $CfConfigPath

Write-Host ' '
Write-Host '🎉 DEPLOYMENT LAUNCHED SUCCESSFULLY!' -ForegroundColor Green
Write-Host '=========================================================='
Write-Host ('S3 Direct Static Link: http://' + $BucketName + '.s3-website-' + $Region + '.amazonaws.com') -ForegroundColor Yellow
Write-Host ('CloudFront CDN Secure Link: https://' + $CfDist) -ForegroundColor Green
Write-Host '=========================================================='
Write-Host '⏳ Note: CloudFront distribution takes a few minutes to fully replicate.' -ForegroundColor Gray
