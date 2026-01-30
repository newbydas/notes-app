DC=docker-compose

# Start everything
up:
	$(DC) up -d --build

# Scale to 2 API replicas
up-scale:
	$(DC) up -d --build --scale api=2

# Stop everything and wipe data
down:
	$(DC) down -v

# Run tests one by one and reset the rate limit in between
test:
	@echo "--- Resetting Redis Rate Limits ---"
	$(DC) exec -T redis redis-cli flushall
	pytest tests/test_idempotency.py
	
	@echo "--- Resetting Redis Rate Limits ---"
	$(DC) exec -T redis redis-cli flushall
	pytest tests/test_reconnect_ordering.py
	
	@echo "--- Resetting Redis Rate Limits ---"
	$(DC) exec -T redis redis-cli flushall
	pytest tests/test_rate_limiting.py

# Simulate a crash of one API container
kill-one:
	powershell -Command "docker ps -q --filter 'name=api' | Select-Object -First 1 | ForEach-Object { docker kill $_ }"

logs:
	$(DC) logs -f api

help:
	@echo "Available commands:"
	@echo "  make up       - Start services"
	@echo "  make up-scale - Start with 2 API replicas"
	@echo "  make test     - Run all tests sequentially"
	@echo "  make down     - Stop and wipe all data"
	@echo "  make kill-one - Kill one API container to test scaling"