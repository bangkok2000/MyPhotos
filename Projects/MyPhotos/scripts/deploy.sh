#!/bin/bash

# MyPhotos Production Deployment Script
# This script handles secure deployment to production environments

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
INFRA_DIR="$PROJECT_ROOT/infra"
ENV_FILE="$INFRA_DIR/.env.production"

# Functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check if Docker is running
    if ! docker info > /dev/null 2>&1; then
        log_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
    
    # Check if Docker Compose is available
    if ! command -v docker-compose > /dev/null 2>&1; then
        log_error "Docker Compose is not installed. Please install it and try again."
        exit 1
    fi
    
    # Check if environment file exists
    if [ ! -f "$ENV_FILE" ]; then
        log_error "Production environment file not found at $ENV_FILE"
        log_info "Please copy .env.production.example to .env.production and configure it."
        exit 1
    fi
    
    log_success "Prerequisites check passed"
}

validate_environment() {
    log_info "Validating environment configuration..."
    
    # Source environment file
    set -a
    source "$ENV_FILE"
    set +a
    
    # Check required variables
    local required_vars=(
        "DOMAIN"
        "POSTGRES_PASSWORD"
        "REDIS_PASSWORD"
        "S3_ACCESS_KEY"
        "S3_SECRET_KEY"
        "MEILISEARCH_MASTER_KEY"
        "NEXTAUTH_SECRET"
        "GRAFANA_PASSWORD"
    )
    
    local missing_vars=()
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done
    
    if [ ${#missing_vars[@]} -gt 0 ]; then
        log_error "Missing required environment variables:"
        printf '  %s\n' "${missing_vars[@]}"
        exit 1
    fi
    
    # Validate password strength
    if [ ${#POSTGRES_PASSWORD} -lt 16 ]; then
        log_warning "PostgreSQL password is shorter than 16 characters"
    fi
    
    if [ ${#REDIS_PASSWORD} -lt 16 ]; then
        log_warning "Redis password is shorter than 16 characters"
    fi
    
    if [ ${#NEXTAUTH_SECRET} -lt 32 ]; then
        log_error "NEXTAUTH_SECRET must be at least 32 characters long"
        exit 1
    fi
    
    log_success "Environment validation passed"
}

security_check() {
    log_info "Performing security checks..."
    
    # Check for default passwords
    local default_passwords=(
        "admin"
        "password"
        "123456"
        "minioadmin"
        "masterKey12345678901234567890123456789012"
    )
    
    for default_pass in "${default_passwords[@]}"; do
        if [ "$POSTGRES_PASSWORD" = "$default_pass" ] || \
           [ "$REDIS_PASSWORD" = "$default_pass" ] || \
           [ "$S3_SECRET_KEY" = "$default_pass" ] || \
           [ "$MEILISEARCH_MASTER_KEY" = "$default_pass" ]; then
            log_error "Default password detected! Please change all default passwords."
            exit 1
        fi
    done
    
    # Check for weak secrets
    if [ "$NEXTAUTH_SECRET" = "your-super-secret-key-here-minimum-32-chars" ]; then
        log_error "Please change NEXTAUTH_SECRET to a secure random string"
        exit 1
    fi
    
    # Check domain configuration
    if [ "$DOMAIN" = "yourdomain.com" ]; then
        log_error "Please set a valid domain in DOMAIN variable"
        exit 1
    fi
    
    log_success "Security checks passed"
}

build_images() {
    log_info "Building Docker images..."
    
    cd "$PROJECT_ROOT"
    
    # Build shared packages
    log_info "Building shared packages..."
    npm run build --workspace=packages/types
    npm run build --workspace=packages/ui
    npm run build --workspace=packages/config
    
    # Build web application
    log_info "Building web application..."
    docker build -t myphotos:latest .
    
    log_success "Docker images built successfully"
}

deploy_services() {
    log_info "Deploying services..."
    
    cd "$INFRA_DIR"
    
    # Stop existing services
    log_info "Stopping existing services..."
    docker-compose -f docker-compose.prod.yml down --remove-orphans
    
    # Start services
    log_info "Starting services..."
    docker-compose -f docker-compose.prod.yml up -d
    
    # Wait for services to be healthy
    log_info "Waiting for services to be healthy..."
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if docker-compose -f docker-compose.prod.yml ps | grep -q "unhealthy"; then
            log_warning "Some services are still unhealthy (attempt $attempt/$max_attempts)"
            sleep 10
            attempt=$((attempt + 1))
        else
            log_success "All services are healthy"
            break
        fi
    done
    
    if [ $attempt -gt $max_attempts ]; then
        log_error "Services failed to become healthy within expected time"
        docker-compose -f docker-compose.prod.yml logs
        exit 1
    fi
}

run_migrations() {
    log_info "Running database migrations..."
    
    # Wait for database to be ready
    local max_attempts=20
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if docker exec myphotos-postgres pg_isready -U myphotos -d myphotos > /dev/null 2>&1; then
            break
        fi
        log_warning "Database not ready (attempt $attempt/$max_attempts)"
        sleep 5
        attempt=$((attempt + 1))
    done
    
    if [ $attempt -gt $max_attempts ]; then
        log_error "Database failed to become ready"
        exit 1
    fi
    
    # Run migrations
    cd "$PROJECT_ROOT/apps/web"
    npm run db:migrate
    
    log_success "Database migrations completed"
}

health_check() {
    log_info "Performing health checks..."
    
    # Wait a bit for services to fully start
    sleep 10
    
    # Check application health
    local health_url="http://localhost/api/health"
    local max_attempts=10
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -f "$health_url" > /dev/null 2>&1; then
            log_success "Application health check passed"
            break
        fi
        log_warning "Health check failed (attempt $attempt/$max_attempts)"
        sleep 5
        attempt=$((attempt + 1))
    done
    
    if [ $attempt -gt $max_attempts ]; then
        log_error "Application health check failed"
        exit 1
    fi
    
    # Check metrics endpoint
    if curl -f "http://localhost/api/metrics" > /dev/null 2>&1; then
        log_success "Metrics endpoint is accessible"
    else
        log_warning "Metrics endpoint is not accessible"
    fi
}

setup_monitoring() {
    log_info "Setting up monitoring..."
    
    # Wait for Prometheus to be ready
    sleep 15
    
    # Check Prometheus
    if curl -f "http://localhost:9090/-/healthy" > /dev/null 2>&1; then
        log_success "Prometheus is running"
    else
        log_warning "Prometheus is not accessible"
    fi
    
    # Check Grafana
    if curl -f "http://localhost:3001/api/health" > /dev/null 2>&1; then
        log_success "Grafana is running"
        log_info "Grafana URL: http://localhost:3001 (admin / $GRAFANA_PASSWORD)"
    else
        log_warning "Grafana is not accessible"
    fi
}

setup_backups() {
    log_info "Setting up automated backups..."
    
    # Create backup directory
    mkdir -p "$INFRA_DIR/postgres/backups"
    
    # Set up cron job for backups (if running on host)
    if [ -z "$DOCKER_HOST" ]; then
        local cron_job="0 2 * * * cd $INFRA_DIR && docker-compose -f docker-compose.prod.yml run --rm backup"
        
        if ! crontab -l 2>/dev/null | grep -q "myphotos-backup"; then
            (crontab -l 2>/dev/null; echo "$cron_job") | crontab -
            log_success "Backup cron job added"
        else
            log_info "Backup cron job already exists"
        fi
    fi
}

show_deployment_info() {
    log_success "Deployment completed successfully!"
    echo
    echo "=== Deployment Information ==="
    echo "Application URL: https://$DOMAIN"
    echo "Health Check: https://$DOMAIN/api/health"
    echo "Metrics: https://$DOMAIN/api/metrics"
    echo "Grafana: http://localhost:3001 (admin / $GRAFANA_PASSWORD)"
    echo "Prometheus: http://localhost:9090"
    echo "MinIO Console: http://localhost:9001"
    echo
    echo "=== Next Steps ==="
    echo "1. Configure your reverse proxy (nginx) to point to this server"
    echo "2. Set up SSL certificates (Let's Encrypt recommended)"
    echo "3. Configure firewall rules"
    echo "4. Set up monitoring alerts"
    echo "5. Test backup and restore procedures"
    echo
    echo "=== Useful Commands ==="
    echo "View logs: docker-compose -f $INFRA_DIR/docker-compose.prod.yml logs -f"
    echo "Stop services: docker-compose -f $INFRA_DIR/docker-compose.prod.yml down"
    echo "Restart services: docker-compose -f $INFRA_DIR/docker-compose.prod.yml restart"
    echo "Update application: ./scripts/deploy.sh --update"
}

main() {
    echo "=== MyPhotos Production Deployment ==="
    echo
    
    # Parse command line arguments
    local update_only=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --update)
                update_only=true
                shift
                ;;
            --help)
                echo "Usage: $0 [--update] [--help]"
                echo "  --update    Update existing deployment"
                echo "  --help      Show this help message"
                exit 0
                ;;
            *)
                log_error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
    
    if [ "$update_only" = true ]; then
        log_info "Update mode - skipping initial checks"
        deploy_services
        run_migrations
        health_check
        show_deployment_info
        exit 0
    fi
    
    # Full deployment
    check_prerequisites
    validate_environment
    security_check
    build_images
    deploy_services
    run_migrations
    health_check
    setup_monitoring
    setup_backups
    show_deployment_info
}

# Run main function
main "$@"
