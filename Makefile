.PHONY: build web test
build: web
	go build -o duoplay .
web:
	cd web && bun install --frozen-lockfile && bun run build
test: build
	go test -race ./internal/...
	cd web && bun run lint && bun run test
