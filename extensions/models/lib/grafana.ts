// Grafana API helpers — direct HTTP access via fetch().
//
// Connection object fields:
//   grafanaUrl - Grafana URL (e.g., "http://grafana.treehouse.local")
//   apiKey     - API key for authentication (optional)

function headers(conn) {
  const h = { "Content-Type": "application/json" };
  if (conn.apiKey) h["Authorization"] = `Bearer ${conn.apiKey}`;
  return h;
}

export async function grafanaApiGet(conn, path) {
  const resp = await fetch(`${conn.grafanaUrl}${path}`, {
    headers: headers(conn),
  });
  if (!resp.ok) {
    throw new Error(
      `Grafana API GET ${path} failed: ${resp.status} ${resp.statusText}`,
    );
  }
  return resp.json();
}

export async function grafanaApiPost(conn, path, body) {
  const resp = await fetch(`${conn.grafanaUrl}${path}`, {
    method: "POST",
    headers: headers(conn),
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    throw new Error(
      `Grafana API POST ${path} failed: ${resp.status} ${resp.statusText}`,
    );
  }
  const text = await resp.text();
  return text ? JSON.parse(text) : {};
}

export async function grafanaApiPut(conn, path, body) {
  const resp = await fetch(`${conn.grafanaUrl}${path}`, {
    method: "PUT",
    headers: headers(conn),
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    throw new Error(
      `Grafana API PUT ${path} failed: ${resp.status} ${resp.statusText}`,
    );
  }
  const text = await resp.text();
  return text ? JSON.parse(text) : {};
}

export async function grafanaApiDelete(conn, path) {
  const resp = await fetch(`${conn.grafanaUrl}${path}`, {
    method: "DELETE",
    headers: headers(conn),
  });
  if (!resp.ok) {
    throw new Error(
      `Grafana API DELETE ${path} failed: ${resp.status} ${resp.statusText}`,
    );
  }
  const text = await resp.text();
  return text ? JSON.parse(text) : {};
}

export async function grafanaApiPostFile(conn, path, localFilePath) {
  // @ts-ignore - Deno API
  const content = await Deno.readTextFile(localFilePath);
  const resp = await fetch(`${conn.grafanaUrl}${path}`, {
    method: "POST",
    headers: headers(conn),
    body: content,
  });
  if (!resp.ok) {
    throw new Error(
      `Grafana API POST ${path} failed: ${resp.status} ${resp.statusText}`,
    );
  }
  const text = await resp.text();
  return text ? JSON.parse(text) : {};
}
