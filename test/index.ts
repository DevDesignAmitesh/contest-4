import { OpenAI } from "openai";

const openai = new OpenAI();

let str = "";

const tools = [{
  type: "function",
  name: "get_weather",
  description: "Get current temperature for provided coordinates in celsius.",
  parameters: {
    type: "object",
    properties: {
      latitude: { type: "number" },
      longitude: { type: "number" }
    },
    required: ["latitude", "longitude"],
    additionalProperties: false
  },
  strict: true
}];

const stream = await openai.responses.create({
  model: "gpt-5.5",
  input: [{ role: "user", content: "heloo how are you?" }],
  tools,
  stream: true,
});

const finalToolCalls = {};

for await (const event of stream) {
  console.log(event);

  if (event.type === 'response.output_item.added') {
    finalToolCalls[event.output_index] = event.item;
  } else if (event.type === 'response.function_call_arguments.delta') {
    const index = event.output_index;
    
    if (finalToolCalls[index]) {
      finalToolCalls[index].arguments += event.delta;
    }
  } else if (event.type === "response.output_text.delta") {
    str += event.delta;
  }
}

// we have tool-call (after streaming)
console.log(finalToolCalls);

// we have basic response (which will diretly send to the client) (with streaming)
console.log(str);
