# ==========================================================
# SAFARIO BACKEND — FULL DEPLOY SCRIPT (JSON-file based)
# ==========================================================

$Region = 'us-east-1'
$FunctionName = 'safario-backend'
$RoleName = 'safario-lambda-execution-role'
$ZipFile = 'backend.zip'
$AccountId = '887183130884'

# ----- STEP 1: Package -----
Write-Host '1/4 Packaging backend...' -ForegroundColor Cyan
if (Test-Path $ZipFile) { Remove-Item $ZipFile }
Compress-Archive -Path 'server.js','lambda.js','package.json','controllers','models','routes','middleware','utils','node_modules' -DestinationPath $ZipFile
Write-Host '  Done.' -ForegroundColor Green

# ----- STEP 2: Ensure IAM Role exists -----
Write-Host '2/4 Checking IAM Role...' -ForegroundColor Cyan
$RoleArn = ''
try {
    $RoleArn = aws iam get-role --role-name $RoleName --query 'Role.Arn' --output text 2>$null
} catch {}

if (-not $RoleArn -or $RoleArn -eq 'None' -or $RoleArn -eq '') {
    Write-Host '  Creating IAM role...'

    $TrustDoc = @{
        Version = '2012-10-17'
        Statement = @(@{
            Effect = 'Allow'
            Principal = @{ Service = 'lambda.amazonaws.com' }
            Action = 'sts:AssumeRole'
        })
    } | ConvertTo-Json -Depth 5

    $TrustDoc | Out-File -FilePath 'trust.json' -Encoding ascii
    $RoleArn = aws iam create-role --role-name $RoleName --assume-role-policy-document file://trust.json --query 'Role.Arn' --output text
    Remove-Item 'trust.json'

    aws iam attach-role-policy --role-name $RoleName --policy-arn 'arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole'
    Write-Host '  Waiting 10s for role propagation...'
    Start-Sleep -Seconds 10
} else {
    Write-Host ('  Role exists: ' + $RoleArn) -ForegroundColor Green
}

# ----- STEP 3: Create or Update Lambda -----
Write-Host '3/4 Creating/Updating Lambda function...' -ForegroundColor Cyan

# Write env vars to a JSON file (avoids all shell escaping issues with & and special chars)
$EnvObj = @{
    Variables = @{
        MONGO_URI  = 'mongodb+srv://travelplanner:abhi%4030%402004@cluster0.qwl0rhk.mongodb.net/safarioDB?retryWrites=true&w=majority&appName=Cluster0'
        JWT_SECRET = 'safarioSecret'
        NODE_ENV   = 'production'
    }
}
$EnvObj | ConvertTo-Json -Depth 3 | Out-File -FilePath 'env.json' -Encoding ascii

$FunctionExists = $false
$null = aws lambda get-function --function-name $FunctionName --region $Region 2>$null
if ($LASTEXITCODE -eq 0) {
    $FunctionExists = $true
}

if ($FunctionExists) {
    Write-Host '  Function exists, updating code...'
    aws lambda update-function-code --function-name $FunctionName --zip-file ('fileb://' + $ZipFile) --region $Region --output text --query 'FunctionName'
    Write-Host '  Waiting for update...'
    aws lambda wait function-updated --function-name $FunctionName --region $Region
    Write-Host '  Updating config...'
    aws lambda update-function-configuration --function-name $FunctionName --environment file://env.json --region $Region --output text --query 'FunctionName'
} else {
    Write-Host '  Creating new function...'
    aws lambda create-function --function-name $FunctionName --runtime 'nodejs18.x' --role $RoleArn --handler 'lambda.handler' --zip-file ('fileb://' + $ZipFile) --environment file://env.json --timeout 15 --memory-size 256 --region $Region --output text --query 'FunctionName'
    Write-Host '  Waiting for function to be active...'
    aws lambda wait function-active-v2 --function-name $FunctionName --region $Region
}

Remove-Item 'env.json'
if (Test-Path $ZipFile) { Remove-Item $ZipFile }
Write-Host '  Lambda ready.' -ForegroundColor Green

# ----- STEP 4: Ensure API Gateway is wired -----
Write-Host '4/4 Wiring API Gateway...' -ForegroundColor Cyan

$ApiId = 'pxn5sjny1b'
$LambdaArn = 'arn:aws:lambda:' + $Region + ':' + $AccountId + ':function:' + $FunctionName

# Check if integration exists
$ExistingIntId = ''
try {
    $ExistingIntId = aws apigatewayv2 get-integrations --api-id $ApiId --region $Region --query 'Items[0].IntegrationId' --output text 2>$null
} catch {}

if (-not $ExistingIntId -or $ExistingIntId -eq 'None' -or $ExistingIntId -eq '') {
    Write-Host '  Creating integration...'
    $ExistingIntId = aws apigatewayv2 create-integration --api-id $ApiId --integration-type 'AWS_PROXY' --integration-uri $LambdaArn --payload-format-version '2.0' --region $Region --query 'IntegrationId' --output text
}
Write-Host ('  Integration: ' + $ExistingIntId) -ForegroundColor Green

# Check if routes exist
$RouteCount = aws apigatewayv2 get-routes --api-id $ApiId --region $Region --query 'length(Items)' --output text
if ($RouteCount -eq '0' -or $RouteCount -eq 'None') {
    Write-Host '  Creating routes...'
    aws apigatewayv2 create-route --api-id $ApiId --route-key 'ANY /{proxy+}' --target ('integrations/' + $ExistingIntId) --region $Region --output text --query 'RouteId'
    aws apigatewayv2 create-route --api-id $ApiId --route-key 'ANY /' --target ('integrations/' + $ExistingIntId) --region $Region --output text --query 'RouteId'
} else {
    Write-Host ('  Routes already exist (' + $RouteCount + ' routes)') -ForegroundColor Green
}

# Ensure Lambda permission
$PermSourceArn = 'arn:aws:execute-api:' + $Region + ':' + $AccountId + ':' + $ApiId + '/*'
try {
    aws lambda add-permission --function-name $FunctionName --statement-id 'apigw-invoke' --action 'lambda:InvokeFunction' --principal 'apigateway.amazonaws.com' --source-arn $PermSourceArn --region $Region --output text --query 'Statement' 2>$null
} catch {
    # Permission likely already exists
}

Write-Host ''
Write-Host 'DONE! Your live backend:' -ForegroundColor Green
Write-Host ('  https://' + $ApiId + '.execute-api.' + $Region + '.amazonaws.com') -ForegroundColor Yellow
