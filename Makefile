.PHONY: build web test test-go test-web
build: web
	go build -o duoplay .
web:
	cd web && bun install --frozen-lockfile && bun --bun run build
test: build test-go test-web
test-go:
	go test -race -count=1 ./internal/...
test-web:
	cd web && bun run lint && bun run test
