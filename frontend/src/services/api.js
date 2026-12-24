const API_BASE_URL = "https://career-mentor-system.onrender.com";

export const getResult = async (attemptId) => {
  const response = await fetch(
    `${API_BASE_URL}/results/${attemptId}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch assessment result");
  }

  return await response.json();
};