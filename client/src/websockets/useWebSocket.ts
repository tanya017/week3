import { useEffect, useRef } from "react";
import { useStore } from "../stores/store";
import type { Stock } from "../types/types";

const SERVER_URL = "ws://localhost:8080";
const PING_EVERY_MS = 25_000; // send ping every 25s 
const PONG_WAIT_MS = 5_000; // if no pong in 5s, connection is dead

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const retryCountRef = useRef<number>(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimeRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pongTimeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { setStock, setConnected } = useStore();

  function getWaitTime(): number {
    const seconds = Math.pow(2, retryCountRef.current);
    return Math.min(seconds, 30) * 1000;
  }

  // Stop the heartbeat timers cleanly
  function stopHeartbeat() {
    if(pingTimeRef.current) {
      clearInterval(pingTimeRef.current);
      pingTimeRef.current = null;
    }
  }

  // Start the heartbeat timer after a successful connection
  function startHeartbeat(ws: WebSocket) {
    stopHeartbeat(); // clear any old timers first

    pingTimeRef.current = setInterval(() => {
      if(ws.readyState !== WebSocket.OPEN) return;
      // send the ping
      ws.send(JSON.stringify({type: "PING", ts: Date.now()}));

      // set a 5 second deadline for the PONG to arrive
    pongTimeRef.current = setTimeout(() => {
      console.warn("PONG timeout - closing zombie connection");
      ws.close(); // triggers onclose - reconnect
    }, PONG_WAIT_MS);

    }, PING_EVERY_MS);
  }

  function connect() {
    console.log(`Connecting to ${SERVER_URL}...`);
    const ws = new WebSocket(SERVER_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      retryCountRef.current = 0;
      // heartbeat code added
      startHeartbeat(ws); // start PING/PONG after connect
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
      const msg = JSON.parse(event.data as string);
      if(msg.type === "PONG") {
        if(pongTimeRef.current) {
          clearTimeout(pongTimeRef.current); // PONG arrived in time
          pongTimeRef.current = null;
        }
        return; // nothing else to do for pong
      }
      const rawData = msg.data || msg.stock;

      if (rawData && msg.type === "SNAPSHOT" || msg.type === "STOCK_UPDATE" || msg.type === "QUOTE") {
        const formattedStock: Stock = {
          ...rawData,
          price: rawData.ltp,
        }
        setStock(formattedStock);
      }

      } catch (err){
        console.error("Parse error:", err);
      }
      // try {
      //   const msg = JSON.parse(event.data);

      //   // 1. Identify if the message contains stock data (SNAPSHOT or UPDATE)
      //   const serverData = msg.data || msg.stock;

      //   if (
      //     (serverData &&
      //       (msg.type === "SNAPSHOT" || msg.type === "STOCK_UPDATE")) ||
      //     msg.type === "QUOTE"
      //   ) {
      //     const formattedStock: Stock = {
      //       symbol: msg.symbol,
      //       price: serverData.ltp, // CRITICAL: Map 'ltp' to 'price'
      //       change: serverData.change,
      //       changePercent: serverData.changePercent,
      //       volume: serverData.volume,
      //       sector: serverData.sector || "N/A",
      //       // Provide defaults for missing fields
      //       name: msg.symbol,
      //       open: serverData.open || 0,
      //       high: serverData.high || 0,
      //       low: serverData.low || 0,
      //       prevClose: serverData.prevClose || 0,
      //     };

      //     setStock(formattedStock);
      //   }
      // } catch (err) {
      //   console.error("Parse error:", err);
      // }
    };

    ws.onclose = () => {
      setConnected(false);
      // heartbeat code added
      stopHeartbeat(); // stop PING/PONG when disconnected
      const waitTime = getWaitTime();
      retryCountRef.current += 1;
      console.log(`Retrying in ${waitTime / 1000}s...`);
      retryTimerRef.current = setTimeout(connect, waitTime);
    };

    ws.onerror = () => {
      console.log("WebSocket error — server may be offline");
    };
  }

  useEffect(() => {
    connect();
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, []);
}
