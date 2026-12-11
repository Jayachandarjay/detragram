const URL_RE = /(https?:\/\/[^\s]+)/g;
const AUDIO = /\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i;

function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_RE).map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="tg-link">
            {part}
          </a>
        ) : (
          part
        )
      )}
    </>
  );
}

function fileName(url: string) {
  try {
    return decodeURIComponent(url.split("?")[0].split("/").pop() || "file").replace(/^\d+-/, "");
  } catch {
    return "file";
  }
}

export default function PostBody({ text }: { text: string }) {
  if (!text) return null;

  if (text.startsWith("POLL\n")) {
    const choices = text
      .split("\n")
      .slice(1)
      .filter(Boolean)
      .map((x) => x.replace(/^\d+\.\s*/, ""));
    return (
      <div className="tg-poll">
        <span className="tg-poll-note">Poll</span>
        <ul>
          {choices.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
    );
  }

  const m = text.match(/^(Music|Document) shared by admin:\n(https?:\/\/\S+)([\s\S]*)$/);
  if (m) {
    const [, kind, url, rest] = m;
    const caption = rest.trim();
    return (
      <div>
        {kind === "Music" || AUDIO.test(url) ? (
          <audio style={{ width: "100%", marginBottom: 8 }} controls preload="none" src={url} />
        ) : (
          <a className="tg-filecard" href={url} target="_blank" rel="noopener noreferrer">
            <b>{fileName(url)}</b>
            <small>Open document</small>
          </a>
        )}
        {caption && (
          <p className="tg-bubble-text">
            <Linkified text={caption} />
          </p>
        )}
      </div>
    );
  }

  return (
    <p className="tg-bubble-text">
      <Linkified text={text} />
    </p>
  );
}
