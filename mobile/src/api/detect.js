import { API_BASE_URL } from "../config";

export async function checkHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) throw new Error(`Health check failed: ${response.status}`);
  return response.json();
}

export async function detectImage(photoUri) {
  const formData = new FormData();
  formData.append("file", {
    uri: photoUri,
    name: "capture.jpg",
    type: "image/jpeg",
  });

  const response = await fetch(`${API_BASE_URL}/detect`, {
    method: "POST",
    body: formData,
    headers: { "Content-Type": "multipart/form-data" },
  });

  if (!response.ok) throw new Error(`Detect failed: ${response.status}`);
  return response.json();
}
