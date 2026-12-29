import { useState } from "react";
import { Link } from "react-router-dom";

// Made-up example. Replace with a real result from your analyzer.
const SAMPLE = {
  score: 72,
  tips: ["Add numbers to your project results", "List Git and testing under skills"],
};

export default function Landing({ checking }) {
  const [demo, setDemo] = useState(false);

  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: 24 }}>
      <h1>Resume AI Analyzer</h1>
      <p>Check your resume and practise for interviews with AI.</p>

      <button onClick={() => setDemo(true)}>Try demo</button>{" "}
      <Link to="/register">Sign up</Link>{" "}
      <Link to="/login">Log in</Link>

      {checking && (
        <p role="status">The server is waking up. Sign-in can take about a minute.</p>
      )}

      {demo && (
        <section>
          <h2>Sample result: {SAMPLE.score}/100</h2>
          <ul>
            {SAMPLE.tips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </section>
      )}
    </main>
  );
}