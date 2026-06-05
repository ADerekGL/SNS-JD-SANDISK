# Audio Process API Contract

## Purpose

This endpoint is the bridge between the browser recording flow and the future `ASR -> Dify -> front-end refill` pipeline.

The front end already:

- records real audio in the browser
- uploads the file with `multipart/form-data`
- falls back to local mock data when the remote endpoint is unavailable

The backend now should return a Dify-style structured JSON payload.

## Endpoint

`POST /api/audio/process`

Recommended local example:

`http://127.0.0.1:8000/api/audio/process`

## Request

Content type:

`multipart/form-data`

Fields:

- `file`: required, recorded audio file, currently sent as `.webm`
- `duration_seconds`: required, integer-like string
- `created_at`: required, ISO 8601 timestamp

Example request fields:

```text
file = recording-1717490000000.webm
duration_seconds = 96
created_at = 2026-06-04T10:20:30.000Z
```

## Response

Content type:

`application/json`

Expected shape:

```json
{
  "success": true,
  "session_id": 2,
  "course_id": 1,
  "clean_text": "课堂清洗后文本",
  "note": {
    "title": "函数的单调性",
    "summary": "本节课总结",
    "key_points": ["要点1", "要点2"],
    "formulas": ["公式1"],
    "examples": ["例题1"],
    "markdown": "# 函数的单调性\n\n..."
  },
  "weak_points": [
    {
      "topic": "薄弱点标题",
      "reason": "学生为什么容易错",
      "evidence": "课堂依据",
      "confidence": 0.8,
      "suggestion": "教学建议"
    }
  ],
  "review": {
    "summary": "复习摘要",
    "quiz": [
      {
        "question": "问题1",
        "answer": "答案1"
      }
    ]
  }
}
```

## Front-end Mapping

The current front end converts the Dify response into existing UI state like this:

- `note.title` -> session title / note title
- `clean_text` -> latest recording transcript preview
- `note.markdown` or structured note fields -> note content
- `note.key_points/formulas/examples` -> note keywords extraction
- `weak_points[0].topic` -> focused weak point concept
- `weak_points[0].reason/evidence/suggestion` -> focused weak point description
- `review.summary` -> tutor summary message
- `review.quiz[]` -> tutor review messages
- `note.key_points.length` or backend count -> archive concept count

## Minimum Back-end Behavior

The minimum acceptable backend implementation is:

1. Accept audio file upload
2. Run ASR and produce transcript
3. Send transcript into Dify
4. Return the Dify-style JSON structure above

## Suggested Internal Pipeline

Recommended server-side order:

1. Save upload temporarily
2. Normalize audio if needed
3. Call ASR
4. Call Dify workflow with transcript text
5. Validate / normalize the Dify JSON fields
6. Return the final response to the front end

## Compatibility Notes

The front end still keeps local fallback logic.

- If `VITE_AUDIO_PROCESS_MODE=mock`, the app always uses local fallback.
- If `VITE_AUDIO_PROCESS_URL` is missing or the request fails, the app automatically falls back to local mock output.
- The remote response should keep field names stable. Avoid mixing old `notes/transcript` and new `note/clean_text` contracts unless you intentionally support both.

## Environment Variables

Front-end variables:

- `VITE_AUDIO_PROCESS_MODE=mock`
- `VITE_AUDIO_PROCESS_MODE=remote`
- `VITE_AUDIO_PROCESS_URL=http://127.0.0.1:8000/api/audio/process`
