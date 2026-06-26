import { useEffect, useState } from "react";
import { APITester } from "./APITester";
import "./index.css";
import axios from "axios";

export function App() {
  const [query, setQuery] = useState<string>("");
  const [result, setResult] = useState<string>("");
  
  async function chat() {
    const response = await axios.get(`http://localhost:4000/chat?query=${query}`, {
      headers: {
        Accept: "text/event-stream",
      },
      responseType: "stream",
      adapter: "fetch", // <- this option can also be set in axios.create()
    });

    const stream = response.data;

    const reader = stream.pipeThrough(new TextDecoderStream()).getReader();

    while (true) {
      const { value, done } = await reader.read();
      console.log(done);
      console.log(value);
      if (done) break;

      // TODO: extract data from it
      const finalVal = value; 
      
      setResult(p => p + finalVal);
    }

    setResult(p => p + "\n\n");

  }
  
  return (
    <div className="max-w-7xl mx-auto p-8 text-center relative z-10">
      <p>{result}</p>
      <br />
      <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} />
      <br />
      <button onClick={chat}>send request</button>
    </div>
  );
}

export default App;
