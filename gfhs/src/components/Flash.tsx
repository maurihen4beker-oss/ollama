export function Flash({ error, ok }: { error?: string | string[]; ok?: string | string[] }) {
  const e = Array.isArray(error) ? error[0] : error;
  const o = Array.isArray(ok) ? ok[0] : ok;
  return (
    <>
      {e && <p className="alert" role="alert">{e}</p>}
      {o && <p className="ok" role="status">{o}</p>}
    </>
  );
}
