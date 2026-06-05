# SmartNote Stick MVP

This project is a Vite + React study assistant prototype that has been extended into a runnable MVP with a real browser recording flow.

## Available scripts

- `npm run dev`: start the front-end dev server
- `npm run build`: production build
- `npm run mock:audio`: start a local mock audio processing API on `http://127.0.0.1:8000`

## Front-end recording flow

The current front end already supports:

- real browser microphone recording via `MediaRecorder`
- local session persistence via `localStorage`
- archive generation after recording
- automatic fallback between remote API and local mock processing
- Dify-style structured JSON refill for notes, weak points, and review content

## Audio processing modes

Configure `.env` based on [.env.example](./.env.example).

### Local fallback only

```env
VITE_AUDIO_PROCESS_MODE=mock
VITE_AUDIO_PROCESS_URL=http://127.0.0.1:8000/api/audio/process
```

In this mode, the front end always uses local mock output.

### Remote processing

```env
VITE_AUDIO_PROCESS_MODE=remote
VITE_AUDIO_PROCESS_URL=http://127.0.0.1:8000/api/audio/process
```

In this mode, the front end sends the recorded audio file to the configured endpoint.
If the request fails, it automatically falls back to local mock output.

## Quick integration test

1. Start the mock API:

```bash
npm run mock:audio
```

2. Set:

```env
VITE_AUDIO_PROCESS_MODE=remote
VITE_AUDIO_PROCESS_URL=http://127.0.0.1:8000/api/audio/process
```

3. Start the front end:

```bash
npm run dev
```

4. Record a short clip in the app.

If everything is wired correctly, the UI should show that the current processing source is `远程接口` instead of `本地回退`.

## API contract

See [guidelines/audio-process-api.md](./guidelines/audio-process-api.md) for the request/response contract expected by the front end.

## Dify Text Workflow Integration

The current Dify MVP processes transcript text first. The browser should call the local proxy, not Dify directly, because the Dify API key must stay server-side.

Start the local proxy:

```powershell
$env:DIFY_API_KEY="app-your-key"
$env:DIFY_BASE_URL="http://127.0.0.1"
$env:DIFY_DEFAULT_COURSE_ID="1"
$env:DIFY_DEFAULT_SESSION_ID="1"
npm run proxy:dify-text
```

Front-end `.env`:

```env
VITE_STUDY_PROCESS_URL=http://127.0.0.1:8001/api/study/process-text
```

Run the app with `npm run dev`, paste a transcript into the Dashboard Dify text workflow panel, and click `生成档案`.

Expected Dify Start inputs:

- `transcript`
- `course_id`
- `session_id`

The proxy sends default `course_id=1` and `session_id=1`; callers can override them in the request body.
