#!/bin/bash
# =============================================================================
# Deployment Script for ecommerce-analytics-hub.co.uk
# =============================================================================
# Provisions AWS infrastructure via CloudFormation, builds the site, syncs
# static assets to S3, and invalidates the CloudFront cache.
#
# Usage:
#   ./infrastructure/deploy.sh              # Full deployment (infra + content)
#   ./infrastructure/deploy.sh --skip-infra # Content-only update (skip CloudFormation)
#
# Prerequisites:
#   - AWS CLI configured with appropriate credentials
#   - Node.js installed (for npm run build)
#   - Domain registered and hosted zone created in Route 53
# =============================================================================

set -e

# =============================================================================
# Configuration Variables
# =============================================================================
STACK_NAME="ecommerce-analytics-hub"
DOMAIN_NAME="ecommerce-analytics-hub.co.uk"
AWS_REGION="eu-west-2"
HOSTED_ZONE_ID=""  # Set to your Route 53 hosted zone ID

# Derived from CloudFormation stack outputs (populated automatically)
TEMPLATE_FILE="infrastructure/cloudformation.yaml"

# =============================================================================
# Colour Output Helpers
# =============================================================================
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Colour

info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
    exit 1
}

step() {
    echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
}

# =============================================================================
# Parse Command-Line Arguments
# =============================================================================
SKIP_INFRA=false

while [[ "$#" -gt 0 ]]; do
    case $1 in
        --skip-infra)
            SKIP_INFRA=true
            shift
            ;;
        *)
            error "Unknown option: $1. Usage: ./deploy.sh [--skip-infra]"
            ;;
    esac
done

# =============================================================================
# Pre-flight Checks
# =============================================================================
step "Running pre-flight checks"

# Check AWS CLI is installed and configured
if ! command -v aws &> /dev/null; then
    error "AWS CLI is not installed. Please install it first: https://aws.amazon.com/cli/"
fi

if ! aws sts get-caller-identity &> /dev/null; then
    error "AWS credentials not configured. Run 'aws configure' first."
fi

info "AWS CLI configured — $(aws sts get-caller-identity --query 'Account' --output text)"

# Check Node.js and npm are available
if ! command -v node &> /dev/null; then
    error "Node.js is not installed. Please install Node.js 18+ first."
fi

if ! command -v npm &> /dev/null; then
    error "npm is not installed. Please install Node.js which includes npm."
fi

info "Node.js $(node --version) detected"

# Verify we're in the project root
if [ ! -f "package.json" ]; then
    error "package.json not found. Please run this script from the project root directory."
fi

# Verify the CloudFormation template exists
if [ ! -f "$TEMPLATE_FILE" ]; then
    error "CloudFormation template not found at $TEMPLATE_FILE"
fi

success "Pre-flight checks passed"

# =============================================================================
# Step 1: Deploy/Update CloudFormation Stack
# =============================================================================
if [ "$SKIP_INFRA" = false ]; then
    step "Deploying CloudFormation stack: $STACK_NAME"

    # Validate the template first
    info "Validating CloudFormation template..."
    if ! aws cloudformation validate-template \
        --template-body "file://$TEMPLATE_FILE" \
        --region "$AWS_REGION" > /dev/null 2>&1; then
        error "CloudFormation template validation failed. Check $TEMPLATE_FILE for errors."
    fi
    success "Template validation passed"

    # Check if stack already exists
    STACK_EXISTS=$(aws cloudformation describe-stacks \
        --stack-name "$STACK_NAME" \
        --region "$AWS_REGION" 2>&1 || true)

    if echo "$STACK_EXISTS" | grep -q "does not exist"; then
        info "Creating new stack: $STACK_NAME"
        if ! aws cloudformation create-stack \
            --stack-name "$STACK_NAME" \
            --template-body "file://$TEMPLATE_FILE" \
            --region "$AWS_REGION" \
            --parameters \
                ParameterKey=DomainName,ParameterValue="$DOMAIN_NAME" \
                ParameterKey=HostedZoneId,ParameterValue="$HOSTED_ZONE_ID" \
            --capabilities CAPABILITY_NAMED_IAM \
            --tags Key=Project,Value=ecommerce-analytics-hub; then
            error "CloudFormation stack creation failed. Check the AWS Console for stack events."
        fi

        info "Waiting for stack creation to complete (this may take several minutes)..."
        if ! aws cloudformation wait stack-create-complete \
            --stack-name "$STACK_NAME" \
            --region "$AWS_REGION"; then
            error "CloudFormation stack creation failed. Run: aws cloudformation describe-stack-events --stack-name $STACK_NAME --region $AWS_REGION"
        fi
    else
        info "Updating existing stack: $STACK_NAME"
        UPDATE_OUTPUT=$(aws cloudformation update-stack \
            --stack-name "$STACK_NAME" \
            --template-body "file://$TEMPLATE_FILE" \
            --region "$AWS_REGION" \
            --parameters \
                ParameterKey=DomainName,ParameterValue="$DOMAIN_NAME" \
                ParameterKey=HostedZoneId,ParameterValue="$HOSTED_ZONE_ID" \
            --capabilities CAPABILITY_NAMED_IAM \
            --tags Key=Project,Value=ecommerce-analytics-hub 2>&1 || true)

        if echo "$UPDATE_OUTPUT" | grep -q "No updates are to be performed"; then
            info "Stack is already up to date — no changes required"
        elif echo "$UPDATE_OUTPUT" | grep -q "error\|Error"; then
            error "CloudFormation stack update failed: $UPDATE_OUTPUT"
        else
            info "Waiting for stack update to complete..."
            if ! aws cloudformation wait stack-update-complete \
                --stack-name "$STACK_NAME" \
                --region "$AWS_REGION"; then
                error "CloudFormation stack update failed. Run: aws cloudformation describe-stack-events --stack-name $STACK_NAME --region $AWS_REGION"
            fi
        fi
    fi

    success "CloudFormation stack deployed successfully"
else
    warn "Skipping infrastructure deployment (--skip-infra flag set)"
fi

# =============================================================================
# Step 2: Retrieve Stack Outputs
# =============================================================================
step "Retrieving stack outputs"

BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$AWS_REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='SiteBucketName'].OutputValue" \
    --output text 2>/dev/null || true)

DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$AWS_REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='CloudFrontDistributionId'].OutputValue" \
    --output text 2>/dev/null || true)

if [ -z "$BUCKET_NAME" ] || [ "$BUCKET_NAME" = "None" ]; then
    error "Could not retrieve S3 bucket name from stack outputs. Ensure the stack is deployed."
fi

if [ -z "$DISTRIBUTION_ID" ] || [ "$DISTRIBUTION_ID" = "None" ]; then
    error "Could not retrieve CloudFront distribution ID from stack outputs. Ensure the stack is deployed."
fi

info "S3 Bucket: $BUCKET_NAME"
info "CloudFront Distribution: $DISTRIBUTION_ID"
success "Stack outputs retrieved"

# =============================================================================
# Step 3: Build the Site
# =============================================================================
step "Building the site"

info "Installing dependencies..."
if ! npm ci --silent 2>/dev/null; then
    if ! npm install --silent 2>/dev/null; then
        error "Failed to install npm dependencies. Check package.json and try 'npm install' manually."
    fi
fi

info "Running build..."
if ! npm run build; then
    error "Site build failed. Fix build errors before deploying."
fi

# Verify dist/ directory exists and has content
if [ ! -d "dist" ] || [ -z "$(ls -A dist 2>/dev/null)" ]; then
    error "Build completed but dist/ directory is empty or missing. Check build configuration."
fi

FILE_COUNT=$(find dist -type f | wc -l | tr -d ' ')
info "Build output: $FILE_COUNT files in dist/"
success "Site built successfully"

# =============================================================================
# Step 4: Sync Files to S3
# =============================================================================
step "Syncing files to S3 bucket: $BUCKET_NAME"

if ! aws s3 sync dist/ "s3://$BUCKET_NAME" \
    --delete \
    --region "$AWS_REGION"; then
    error "S3 sync failed. Check AWS permissions and bucket configuration."
fi

success "Files synced to S3 successfully"

# =============================================================================
# Step 5: Invalidate CloudFront Cache
# =============================================================================
step "Invalidating CloudFront cache"

INVALIDATION_OUTPUT=$(aws cloudfront create-invalidation \
    --distribution-id "$DISTRIBUTION_ID" \
    --paths "/*" 2>&1 || true)

if echo "$INVALIDATION_OUTPUT" | grep -q "error\|Error"; then
    warn "CloudFront cache invalidation failed. Content will refresh when TTL expires."
    warn "Details: $INVALIDATION_OUTPUT"
else
    INVALIDATION_ID=$(echo "$INVALIDATION_OUTPUT" | grep -o '"Id": "[^"]*"' | head -1 | cut -d'"' -f4)
    info "Invalidation created: $INVALIDATION_ID"
    success "CloudFront cache invalidation initiated"
fi

# =============================================================================
# Deployment Complete
# =============================================================================
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  Deployment complete!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${BLUE}Site URL:${NC}    https://$DOMAIN_NAME"
echo -e "  ${BLUE}S3 Bucket:${NC}   $BUCKET_NAME"
echo -e "  ${BLUE}CloudFront:${NC}  $DISTRIBUTION_ID"
echo -e "  ${BLUE}Region:${NC}      $AWS_REGION"
echo ""
info "Note: CloudFront invalidation may take 1-2 minutes to propagate globally."
