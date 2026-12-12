# OpenKubes Academy – everyday commands. Production publication is manual and gated (see RELEASE.md).
REPO ?= openkubes/ok-academy

.PHONY: test build site serve release-dry-run release status mcp-test mcp-serve

test:            ## full acceptance run
	sh tests/run.sh

build:           ## validate + build dist/ and editions/web/academy/
	python3 tools/academy.py build

site: build      ## assemble and check site/ for trainer.openkubes.org
	python3 tools/site.py build
	python3 tools/site.py check

serve: site      ## preview locally on http://localhost:8000
	python3 -m http.server 8000 -d site

release-dry-run: ## build + validate on GitHub from reviewed main, no publication
	gh workflow run academy-pages-release.yml --repo $(REPO) --ref main -f dry_run=true

release:         ## publish reviewed main: make release SHA=<full sha of reviewed main>
	@test -n "$(SHA)" || (echo "SHA=<full reviewed main sha> required" && exit 1)
	gh workflow run academy-pages-release.yml --repo $(REPO) --ref main -f dry_run=false -f expected_sha=$(SHA) -f release_confirmation=PUBLISH_ACADEMY_OPENKUBES_ORG

status:          ## recent release runs and the release switch
	gh run list --repo $(REPO) --workflow academy-pages-release.yml --limit 10
	gh variable get ACADEMY_PAGES_RELEASE_ENABLED --repo $(REPO) || true

mcp-test:        ## MCP server: build, embed dist/ bundles, MCP client tests in Node.js and in local workerd
	cd mcp && npm ci --ignore-scripts --no-audit --no-fund && npm test && npm run test:worker

mcp-serve:       ## MCP server locally on http://127.0.0.1:8787/mcp (read-only, stateless)
	cd mcp && npm run build && npm start
