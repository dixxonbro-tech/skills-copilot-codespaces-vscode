# iQ — upQue event coordination assistant

iQ is a small, dependency-free service foundation for the upQue platform. It provides
company-isolated profiles, staff records, knowledge documents, artifact uploads, and
context for an event-coordination AI agent. The service builds a system prompt and
company-specific context; connect that response to the model/provider and user interface
already used by upQue.

## Run

Requires Python 3.10 or later. Set an administrator token before starting the API:

```sh
export IQ_ADMIN_TOKEN='replace-with-a-long-random-secret'
python -m iq.server
```

By default the service listens on `127.0.0.1:8080` and stores data in `iq.sqlite3`.
Configure `IQ_HOST`, `IQ_PORT`, and `IQ_DATABASE` for deployment. Put the API behind
upQue's authenticated backend or a TLS reverse proxy before exposing it beyond localhost.
Do not commit the administrator token or company API keys.

## API

All requests and responses use JSON. Company provisioning requires the administrator
bearer token; the generated company API key is returned once and must be kept secret.
All company routes require that company's bearer key, so one tenant cannot access another
tenant's profile, staff, knowledge, or artifacts.

| Method and path | Purpose |
| --- | --- |
| `POST /companies` | Create a company. Body: `{"name":"...", "profile":{...}}` |
| `GET /companies/{id}/profile` | Read the company profile |
| `POST /companies/{id}/profile` | Replace profile. Body: `{"profile":{...}}` |
| `POST /companies/{id}/staff` | Add a staff member: `{"name":"...", "role":"...", "details":{...}}` |
| `POST /companies/{id}/knowledge` | Add a text document: `{"title":"...", "content":"..."}` |
| `POST /companies/{id}/artifacts` | Store an artifact as base64: `{"filename":"logo.png", "media_type":"image/png", "data":"..."}` |
| `GET /companies/{id}/artifacts` | List this company's artifact metadata |
| `GET /companies/{id}/artifacts/{artifact_id}` | Download an artifact |
| `GET /companies/{id}/assistant/context?query=...` | Get iQ's base instructions and relevant company context for an AI call |

For company provisioning, call `POST /companies` with the administrator credential in the
HTTP authorization header. Use the generated company API key in that header for company
routes.

Documents are limited to 100,000 characters, and artifacts to 2 MB. Context includes
company profile, staff, and up to five query-matched knowledge documents. Uploaded
artifacts are retained as company-scoped records; this initial service does not extract
text from binary files or serve a model response. Do not send company content to an AI
provider unless that provider is approved for the company's data.

## Keeping iQ aligned with upQue

The repositories are independent: GitHub does not automatically deliver another
repository's commits to this one. Configure the upQue repository to send a
`repository_dispatch` event (type `upque-structure-updated`) to this repository whenever
its default branch changes. Include the upQue commit SHA and repository URL in the
payload. The receiving workflow, deployment, and any automated commit/sync policy must
be configured with an appropriately scoped GitHub token and reviewed for the intended
upQue source; this repository does not have access to `zyntune/upque` or its credentials.

## Test

```sh
python -m unittest discover -s tests -v
```
