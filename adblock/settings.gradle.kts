// Dhal is a standalone build: run it with `../gradlew -p adblock ...` from the repository root.
// It shares only the version catalog with the Hayat app; no code is shared.
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
    versionCatalogs {
        create("libs") {
            from(files("../gradle/libs.versions.toml"))
            library("androidx-webkit", "androidx.webkit:webkit:1.18.0")
        }
    }
}

rootProject.name = "Dhal"
include(":app")
