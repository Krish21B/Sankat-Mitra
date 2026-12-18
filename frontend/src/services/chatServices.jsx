import axios from "axios";

const API_URL = "/api";

export async function sendMessage(message) {

  const response = await axios.post(
    `${API_URL}/chat`,
    {
      message: message
    }
  );

  return response.data.response;
}