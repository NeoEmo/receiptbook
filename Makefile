ifeq ($(OS),Windows_NT)
GRADLEW ?= gradlew.bat
NPM ?= npm.cmd
else
GRADLEW ?= ./gradlew
NPM ?= npm
endif
PROFILE ?= local

# Имя образа и volume для docker-целей
IMAGE ?= receiptbook:local
DATA_VOLUME ?= receiptbook-data

.PHONY: help run test jacoco build dist create-all-txt-java \
        install frontend-build frontend-test frontend-dev check ci \
        spotlessCheck docker-build docker-run web-up web-down web-up-mailpit \
        backup-local restore-local backup-web restore-web

help:
	@echo make run            - запустить приложение (профиль $(PROFILE))
	@echo make test           - прогнать тесты бэкенда
	@echo make jacoco         - обновить отчёт JaCoCo
	@echo make build          - собрать frontend + bootJar
	@echo make dist           - собрать переносимый dist/
	@echo
	@echo make install        - установить зависимости фронтенда (npm ci)
	@echo make frontend-build - собрать фронтенд без переустановки зависимостей
	@echo make frontend-test  - прогнать тесты фронтенда (Vitest)
	@echo make frontend-dev   - запустить Vite dev-сервер (блокирующая команда)
	@echo
	@echo make check          - все тесты и spotless: бэкенд + фронтенд
	@echo make ci             - check + build (как в CI/Docker)
	@echo
	@echo make docker-build   - собрать Docker-образ $(IMAGE)
	@echo make docker-run     - запустить образ $(IMAGE) на :8080
	@echo make web-up         - поднять web-compose с PostgreSQL
	@echo make web-down       - остановить web-compose
	@echo make web-up-mailpit - web-compose + Mailpit
	@echo make backup-local   - бэкап локальной H2
	@echo make restore-local  - восстановить локальную H2
	@echo make backup-web     - бэкап PostgreSQL из web-compose
	@echo make restore-web    - восстановить PostgreSQL из web-compose
	@echo
	@echo Переопределение: make run PROFILE=web, make docker-run IMAGE=my:tag
	@echo Для Windows: make GRADLEW=gradlew.bat NPM=npm.cmd ...

run:
	$(GRADLEW) bootRun --args="--spring.profiles.active=$(PROFILE)"

test:
	$(GRADLEW) test

spotlessCheck:
	$(GRADLEW) spotlessCheck

jacoco:
	$(GRADLEW) jacocoTestReport
	@echo JaCoCo: build/reports/jacoco/test/html/index.html

install:
	cd frontend && $(NPM) ci

frontend-build: install
	cd frontend && $(NPM) run build

frontend-test: install
	cd frontend && $(NPM) test

frontend-dev:
	cd frontend && $(NPM) run dev

check: spotlessCheck test frontend-test

build: install
	cd frontend && $(NPM) run build
	$(GRADLEW) clean bootJar

ci: check build

dist: build
	$(GRADLEW) dist

docker-build:
	docker build -t $(IMAGE) .

docker-run:
	docker run --rm -p 8080:8080 -e SPRING_DATASOURCE_URL="jdbc:h2:file:/app/data/receiptbook;DB_CLOSE_ON_EXIT=FALSE" -e APP_STORAGE_DIR=/app/uploads -v $(DATA_VOLUME):/app/data -v receiptbook-uploads:/app/uploads -v $(CURDIR)/.secrets:/app/.secrets:ro $(IMAGE)

web-up:
	docker compose -f docker-compose.web.yml up --build

web-down:
	docker compose -f docker-compose.web.yml down

web-up-mailpit:
	docker compose -f docker-compose.web.yml --profile mailpit up --build

backup-local:
ifeq ($(OS),Windows_NT)
	powershell -ExecutionPolicy Bypass -File scripts/backup-local.ps1
else
	./scripts/backup-local.sh
endif

restore-local:
ifeq ($(OS),Windows_NT)
	powershell -ExecutionPolicy Bypass -File scripts/restore-local.ps1
else
	./scripts/restore-local.sh
endif

backup-web:
ifeq ($(OS),Windows_NT)
	powershell -ExecutionPolicy Bypass -File scripts/backup-postgres.ps1
else
	./scripts/backup-postgres.sh
endif

restore-web:
ifeq ($(OS),Windows_NT)
	powershell -ExecutionPolicy Bypass -File scripts/restore-postgres.ps1
else
	./scripts/restore-postgres.sh
endif

create-all-txt-java:
	find src -type f -name "*.java" -exec cat {} + > all_java.txt

create-all-txt-js:
	find src/frontend -type f -name "*.js" -exec cat {} + > all_js.txt

create-all-txt-jsx:
	find src/frontend -type f -name "*.jsx" -exec cat {} + > all_jsx.txt

create-all-txt-css:
	find src/frontend -type f -name "*.css" -exec cat {} + > all_css.txt

create-all-txt-html:
	find src/frontend -type f -name "*.html" exec cat {} + > all_html.txt

all-dump-code:
	create-all-txt-java
	create-all-txt-js
	create-all-txt-jsx
	create-all-txt-css
	create-all-txt-html