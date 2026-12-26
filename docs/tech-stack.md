# Tech stack

One line per library or service, with why it is here. A PR that adds one adds its line.

## Backend
- **Python 3.13** (Docker image `python:3.13-slim`)
- **Flask:** the API routes
- **gunicorn:** runs the Flask app in the container
- **psycopg 3:** talks to Postgres, with plain SQL
- **boto3:** talks to S3 (and MinIO locally), and makes the temporary links
- **redis:** the Python client for the cache

## Data
- **Postgres 16:** shows and clips
- **S3:** video files
- **Redis:** short-lived copies of the show and clip lists. Optional: the API works without it

## Local (docker-compose.yml)
- **Postgres 16**, **Redis 7**, and **MinIO** in place of S3

## AWS (Mateo only)
- **RDS:** Postgres, private
- **S3:** the clips bucket
- **ElastiCache:** Redis
- **ECR:** stores the Docker image
- **ECS Fargate:** runs the API (0.25 vCPU, 512 MB)
- **ALB:** the public address, HTTP only today
- **Secrets Manager:** secrets for the running API

## Checks
- **pytest**, **pytest-cov** and **ruff**
- **GitHub Actions:** CI (test, then docker-build)

## Frontend
Approved by Mateo, 2026-12-26 (#2).
- **Plain HTML, CSS and JavaScript**, no framework and no build step: the site is two views and a
  pop-up, and the files work on any static host
- **trace.moe** (public API, no key, #63): guesses the anime, episode and time from a visitor's screenshot.
  The browser calls it directly. Free for 100 searches a day per visitor, and not for commercial use
- **Node's built-in test runner** (`node --test`): frontend tests with no packages to install
