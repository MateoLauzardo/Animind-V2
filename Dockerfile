# Start from a small official Python 3.13 image
FROM python:3.13-slim

# Work inside /app for all following steps
WORKDIR /app

# Copy only the dependency list first, so Docker can cache the install layer
COPY requirements.txt .

# Install the runtime libraries without keeping pip's download cache
RUN pip install --no-cache-dir -r requirements.txt

# Copy only the application code (no tests, no .venv)
COPY app ./app

# Create a non-root user to run the app
RUN useradd --create-home appuser

# Switch to that user, so the app does not run as root
USER appuser

# Document that the app listens on port 5000
EXPOSE 5000

# Start gunicorn, which calls the build_app() factory to get the Flask app
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "app.main:build_app()"]
