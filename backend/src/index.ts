import express from "express";
import { OpenAI } from "openai";
import { SYSTEM_INSTRUCTION } from "./prompt";
import { TOOL_IMPLEMENTATIONS, TOOLS } from "./tools";
import { messageManager } from "./mesage.manager";
import cors from "cors";

const app = express();
const port = 4000;
app.use(express.json())
app.use(cors())
const MAX_STEPS = 6;

const openai = new OpenAI();

app.get("/chat", async (req, res) => {
  let steps = 0;
  const { query } = req.query as { query: string | undefined };
  
  if (!query) {
    res.status(403).json({ message: "invalid prompt" });
    return;
  }
  
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  
  res.write(`Connected to server\n\n`);
  
  // MY_CODE
  // messageManager.add({
  //   content: query,
  //   role: "user"
  // })

  // while (steps < MAX_STEPS) {
  //   console.log("first loop starts");
  //   let hasToolCall = false;
  //   steps ++;
    
  //   const stream = await openai.responses.create({
  //     model: "gpt-5.5",
  //     input: [
  //       {
  //         role: "system", 
  //         content: SYSTEM_INSTRUCTION 
  //       },
  //       ...messageManager.get()
  //     ],
  //     tools: TOOLS,
  //     stream: true,
  //   });

  //   let finalToolCalls = []
    
  //   for await (const event of stream) {
  //     console.log("second loop starts")

  //   if (
  //       event.type === "response.output_item.done" &&
  //       event.item.type === "function_call"
  //   ) {
  //       finalToolCalls.push(event.item);
  //   } else if (event.type === "response.output_text.delta") {
  //       res.write(`data: ${event.delta}\n\n`)
  //     }
  //   }

  //   for (const val of Object.values(finalToolCalls)) {
  //     console.log("val", val);
  
  //     if (val.type === "function_call") {
  //       hasToolCall = true;
        
  //       const TOOL_TO_CALL = TOOL_IMPLEMENTATIONS[val.name];
        
  //       console.log("TOOL_TO_CALL", TOOL_TO_CALL)
        
  //       messageManager.add({
  //         content: `
  //           <TOOL_CALLED>
  //             ${TOOL_TO_CALL}
  //           <TOOL_CALLED>
  //         `,
  //         role: "assistant"
  //       })
        
  //       const TOOL_RESPONSE = await TOOL_TO_CALL(JSON.parse(val.arguments ?? "{}"));
        
  //       console.log("TOOL_RESPONSE", TOOL_RESPONSE);
        
  //       messageManager.add({
  //         content: `
  //           <TOOL_RESPONSE>
  //             ${TOOL_RESPONSE}
  //           <TOOL_RESPONSE>
  //         `,
  //         role: "assistant"
  //       })
  //     } else {
  //     }
  //   }

  //   console.log("finalToolCalls");
  //   console.log(finalToolCalls);
    
  //   if (!hasToolCall) break;
  // }
  
  // AI_CODE
  let previousResponseId: string | undefined;
  let toolOutputs = [];

  try {
    while (steps < MAX_STEPS) {
      const stream = await openai.responses.create({
        model: "gpt-5.5",
        previous_response_id: previousResponseId,
        // input: [
        //   {
        //     role: "system",
        //     content: SYSTEM_INSTRUCTION
        //   },
        //   {
        //     role: "user",
        //     content: previousResponseId === undefined
        //     ? query
        //     : JSON.stringify(toolOutputs)
        //   },
        // ],
      input:
        previousResponseId === undefined
          ? [
              {
                role: "system",
                content: SYSTEM_INSTRUCTION,
              },
              {
                role: "user",
                content: query,
              },
            ]
          : toolOutputs,
        tools: TOOLS,
        stream: true,
      });
  
      let toolCalls = [];
  
      for await (const event of stream) {
        console.log(event);
        
        switch (event.type) {
          case "response.created":
            previousResponseId = event.response.id;
            break;
  
          case "response.output_text.delta":
            res.write(`${event.delta}\n\n`);
            break;
  
          case "response.output_item.done":
            if (event.item.type === "function_call") {
              toolCalls.push(event.item);
            }
            break;
        }
      }
  
      if (toolCalls.length === 0) {
        break;
      }
  
      toolOutputs = [];
  
      for (const call of toolCalls) {
        const tool = TOOL_IMPLEMENTATIONS[call.name];
  
        console.log("tool getting used", tool);
        
        try {
          const output = await tool(JSON.parse(call.arguments));
    
          console.log("tool response", output);
          
          toolOutputs.push({
            type: "function_call_output",
            call_id: call.call_id,
            output: JSON.stringify(output),
          });
        } catch (e) {
          console.log("ERROR_HEREE", e)
        }
      }
  
      steps++;
    }
    
    console.log("all the loop ends")
  
    steps = 0;
    res.end();
  } catch (e) {
    console.log("IS_ERROR_HEREE", e)
    res.end();
  }
})

app.listen(port, () => console.log(`code is running at ${port}`))
