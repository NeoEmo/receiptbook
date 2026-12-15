import java.security.KeyPairGenerator
import java.util.Base64
import org.gradle.api.tasks.Sync

plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("com.diffplug.spotless") version "8.12.0"
    jacoco
}

group = "hexlet.code"
version = "0.0.1-SNAPSHOT"
description = "ReceiptBook"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.springframework.boot:spring-boot-h2console")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    compileOnly("org.projectlombok:lombok")
    developmentOnly("org.springframework.boot:spring-boot-devtools")
    runtimeOnly("com.h2database:h2")
    runtimeOnly("org.postgresql:postgresql")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.flywaydb:flyway-database-postgresql")
    annotationProcessor("org.projectlombok:lombok")
    annotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")
    testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
    testImplementation("org.springframework.security:spring-security-test")
    testImplementation("org.testcontainers:testcontainers-junit-jupiter")
    testImplementation("org.testcontainers:testcontainers-postgresql")
    testCompileOnly("org.projectlombok:lombok")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
    testAnnotationProcessor("org.projectlombok:lombok")
    testAnnotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")

    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-oauth2-resource-server")
    implementation("org.springframework.boot:spring-boot-starter-mail")
    implementation("org.springframework.boot:spring-boot-starter-actuator")

    // Source: https://mvnrepository.com/artifact/org.mapstruct/mapstruct
    implementation("org.mapstruct:mapstruct:1.6.3")
    annotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")
    testAnnotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")

    // Source: https://mvnrepository.com/artifact/org.openapitools/jackson-databind-nullable
    implementation("org.openapitools:jackson-databind-nullable:0.2.13")

    // Source: https://mvnrepository.com/artifact/org.springdoc/springdoc-openapi-starter-webmvc-ui
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:3.2.1")
}

val frontendDist = layout.projectDirectory.dir("frontend/dist")

tasks.processResources {
    if (frontendDist.asFile.exists()) {
        from(frontendDist) {
            into("static")
        }
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
}

tasks.jacocoTestReport {
    dependsOn(tasks.test)
    reports {
        xml.required.set(true)
        html.required.set(true)
    }
}

/**
 * Spotless Configuration
 * My personal Spotless config
 */
spotless {
    java {
        // Use the default importOrder configuration
        importOrder()


        leadingSpacesToTabs()
        removeUnusedImports()

        // or forbidWildcardImports(), see below
        expandWildcardImports()

        forbidModuleImports()
        shortenFullyQualifiedTypes() // replaces fully-qualified type names with simple names + imports
        replaceStaticImports() // replaces static imports with qualified references + imports, see below

        // Cleanthat will refactor your code, but it may break your style: apply it before your formatter
        cleanthat()     // has its own section below

        princeOfSpace()
            .indentStyle("TABS")
            .indentSize(1)
            .lineLength(105)
            .wrapStyle("BALANCED")
            .closingParenOnNewLine(true)
            .trailingCommas(true)
            .javaLanguageLevel(25)

        tableTestFormatter() // has its own section below

        formatAnnotations()  // fixes formatting of type annotations, see below
    }
}

tasks.register("generateJwtKeys") {
    description = "Generates RSA key pair for JWT into .secrets/"
    doLast {
        val secretsDir = layout.projectDirectory.dir(".secrets").asFile
        val privateKeyFile = secretsDir.resolve("jwt_private_key")
        val publicKeyFile = secretsDir.resolve("jwt_public_key")
        if (privateKeyFile.exists() && publicKeyFile.exists()) {
            return@doLast
        }

        secretsDir.mkdirs()
        val generator = KeyPairGenerator.getInstance("RSA")
        generator.initialize(2048)
        val keyPair = generator.generateKeyPair()
        val encoder = Base64.getMimeEncoder(64, byteArrayOf('\n'.code.toByte()))

        privateKeyFile.writeText(
            "-----BEGIN PRIVATE KEY-----\n" +
                encoder.encodeToString(keyPair.private.encoded) +
                "\n-----END PRIVATE KEY-----\n"
        )
        publicKeyFile.writeText(
            "-----BEGIN PUBLIC KEY-----\n" +
                encoder.encodeToString(keyPair.public.encoded) +
                "\n-----END PUBLIC KEY-----\n"
        )
        println("Generated JWT RSA keys in ${secretsDir.absolutePath}")
    }
}

tasks.register<Sync>("dist") {
    description = "Builds a portable distribution in dist/"
    dependsOn("bootJar", "generateJwtKeys")
    into(layout.projectDirectory.dir("dist"))
    from(layout.buildDirectory.dir("libs")) {
        include("*.jar")
        exclude("*-plain.jar")
        rename { "receiptbook.jar" }
    }
    from(layout.projectDirectory.dir(".secrets")) {
        into(".secrets")
    }
    from(layout.projectDirectory.dir("scripts")) {
        include("run-local.cmd", "run-local.sh")
        rename { name -> if (name == "run-local.cmd") "run.cmd" else "run.sh" }
    }
    from(layout.projectDirectory.dir("scripts/selfhosting")) {
        into("selfhosting")
    }
    from(layout.projectDirectory.file("docker-compose.local-pg.yml"))
    preserve {
        include("logs/**")
    }
    doLast {
        layout.projectDirectory.file("dist/run.sh").asFile.setExecutable(true)
    }
}

tasks.named("bootRun") {
    dependsOn("generateJwtKeys")
}

tasks.named("test") {
    dependsOn("generateJwtKeys")
}
