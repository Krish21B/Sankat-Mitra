# Sankat-Mitra

**AI-assisted disaster information, risk awareness and emergency support platform for India.**

Sankat-Mitra is a disaster-management application designed to bring together weather information, emergency alerts, disaster-related news, geospatial services and AI-assisted guidance in one platform.

Its goal is to help people access relevant disaster information and discover emergency resources.

## Application capabilities

The application includes the following components:

- **Weather:** Weather forecasts and related environmental information.
- **Air quality:** Current air-quality information and spatial visualization.
- **Emergency alerts:** Disaster and weather-related alert information.
- **Disaster news:** Information aggregated from official and other configured sources.
- **Maps and geospatial services:** Map-based information and location-related services.
- **Emergency resources:** Discovery of hospitals, shelters and rescue-related services.
- **Routing:** Route calculation through configured routing services.
- **AI assistant:** A chatbot for disaster-related information and assistance.
- **Voice services:** Speech transcription and text-to-speech functionality.
- **Administration:** Administrative interfaces and account-related functionality.

Availability of individual services depends on configured external providers, credentials, data sources and deployment settings.

## Technology stack

### Frontend

- React
- Vite
- Tailwind CSS
- React Router
- Axios
- MapLibre and mapping integrations

### Backend

- Python
- FastAPI
- Pydantic
- SQLAlchemy
- Alembic
- Uvicorn

### Database

- PostgreSQL
- PostGIS

### AI and data processing

- Python
- Pandas
- NumPy
- XGBoost
- Configurable AI inference services

## Architecture

```text
External Data Sources
        |
        v
Backend Services and Integrations
        |
        v
FastAPI Application
        |
        +----------------------+
        |                      |
        v                      v
PostgreSQL / PostGIS      AI and Data Services
        |                      |
        +----------+-----------+
                   |
                   v
             React Frontend
                   |
                   v
              End Users
```

## Development and deployment

The repository contains the frontend and backend application source code.

- Frontend: React and Vite.
- Backend: FastAPI and Python.
- Database: PostgreSQL with PostGIS.
- Database schema changes: Alembic migrations.
- Intended hosting architecture: Vercel for the frontend and Render for the backend and managed database.
- Public application hostname: To be configured.

Deployment requires environment variables and any external API credentials used by enabled services.

Never commit `.env` files, API keys, access tokens, database passwords or private credentials.

## Model and prediction limitations

Sankat-Mitra is a disaster information and decision-support application. It must not imply that natural disasters can always be predicted with certainty.

Experimental and research-stage prediction models must be distinguished from validated operational services. In particular, flood-prediction research is separate from the application's initial release and must not be represented as an approved production forecasting service.

Weather observations, forecasts, alerts, model outputs and AI-generated explanations have different sources and limitations. Users should consult relevant official authorities for emergency instructions.

## Project status

The application is under active development. Deployment, external service integration, security testing and cloud verification are part of the release process.

## Safety notice

Sankat-Mitra is intended to support access to information and emergency resources. It does not replace official disaster-management instructions, emergency services or professional judgment.
