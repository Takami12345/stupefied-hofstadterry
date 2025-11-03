interface User {
  id: string;
  username: string;
  email: string;
  role: "admin" | "user";
}

interface Simulation {
  id: string;
  userId: string;
  scores: {
    /* 5 критериев */
  };
  feedback: string;
  transcript: string[];
  audioUrl?: string;
}
