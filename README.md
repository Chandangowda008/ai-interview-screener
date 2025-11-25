    # Mini AI Interview Screener (Backend)

    Project: a small backend service that evaluates candidate answers and returns a numeric score, a one-line summary, and one improvement suggestion.

    Tech stack: Node.js + Express. The service uses an Ollama-compatible endpoint when configured (`OLLAMA_URL`), and falls back to a local heuristic evaluator so you can run and test without any cloud key.

    Quick notes:
    - Use `Express` for routing and middleware.
    - By default the app will try Ollama at `http://localhost:11434` if `OLLAMA_URL` is set; otherwise a deterministic local evaluator is used.

    Installation

    1. Copy `.env.example` to `.env` and set your `OLLAMA_URL` and `OLLAMA_API_KEY` if you have an Ollama server.
    2. Install dependencies:

    ```powershell
    npm install
    ```

    Run

    ```powershell
    # For a temporary session
    # $env:OLLAMA_API_KEY="your_key"
    # $env:OLLAMA_URL="http://localhost:11434"
    npm start
    ```

    APIs

    - `POST /evaluate-answer` — body: `{ "answer": "..." }` — returns `{ score, summary, improvement }`.
    - `POST /rank-candidates` — body: `{ "answers": ["a","b"] }` — returns `{ ranked: [ { answer, score, summary, improvement }, ... ] }` sorted highest score first.

    Example PowerShell requests:

    ```powershell
    # Evaluate single answer
    $body = '{"answer":"I always write tests and prefer TDD."}'
    Invoke-RestMethod -Method POST -Uri http://localhost:3000/evaluate-answer -Body $body -ContentType 'application/json'

    # Rank candidates
    $body = '{"answers":["I like tests","I prefer manual testing"]}'
    Invoke-RestMethod -Method POST -Uri http://localhost:3000/rank-candidates -Body $body -ContentType 'application/json'
    ```

    Implementation notes:
    - The `llmService` will call an Ollama HTTP API when `OLLAMA_URL` is present and parse the model's JSON output.
    - If Ollama is not configured or the call fails, the service uses a simple heuristic evaluator so the endpoints continue to work for testing and demos.

    Security
    - Do not commit `.env` to source control. Use `.gitignore` (already added) and secret managers for production.

    Next steps / Improvements

    - Add tests and CI.
    - Add rate-limiting and API authentication for production.
    - Swap to a cloud LLM provider or local gpt4all integration for higher-fidelity scoring.
