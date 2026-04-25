import React, { useEffect, useRef } from "react";
import { View, StyleSheet, StatusBar } from "react-native";
import { WebView } from "react-native-webview";

const HTML_CONTENT = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>MY PG – Splash Screen</title>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&family=Poppins:wght@300;400;600;700&display=swap" rel="stylesheet">
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  html, body { width: 100%; height: 100%; }

  body {
    min-height: 100vh;
    background: linear-gradient(135deg, #0f0f2a 0%, #1a1a4e 25%, #1e2a6e 50%, #1a3a5c 75%, #0f1f3a 100%);
    background-size: 400% 400%;
    animation: gradientShift 12s ease infinite;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Poppins', sans-serif;
    overflow: hidden;
    position: relative;
  }
  @keyframes gradientShift {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  /* Premium noise texture overlay */
  .noise {
    position: fixed; inset: 0;
    opacity: 0.03;
    pointer-events: none;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
  }

  /* Ambient orbs */
  .orb { position: fixed; border-radius: 50%; pointer-events: none; filter: blur(60px); }
  .orb1 {
    width: 50vmax; height: 50vmax;
    background: radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 70%);
    top: -20%; left: -15%;
    animation: orbFloat1 15s ease-in-out infinite;
  }
  .orb2 {
    width: 40vmax; height: 40vmax;
    background: radial-gradient(circle, rgba(139, 92, 246, 0.25) 0%, transparent 70%);
    bottom: -10%; right: -10%;
    animation: orbFloat2 18s ease-in-out infinite;
  }
  .orb3 {
    width: 30vmax; height: 30vmax;
    background: radial-gradient(circle, rgba(34, 197, 94, 0.2) 0%, transparent 70%);
    top: 50%; left: 60%;
    animation: orbFloat3 20s ease-in-out infinite;
  }
  .orb4 {
    width: 25vmax; height: 25vmax;
    background: radial-gradient(circle, rgba(59, 130, 246, 0.2) 0%, transparent 70%);
    top: 20%; right: 10%;
    animation: orbFloat4 16s ease-in-out infinite;
  }
  @keyframes orbFloat1 { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(30px,-40px) scale(1.1)} 66%{transform:translate(-20px,20px) scale(0.95)} }
  @keyframes orbFloat2 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-40px,30px) scale(1.05)} }
  @keyframes orbFloat3 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(25px,-25px) scale(1.08)} }
  @keyframes orbFloat4 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(-15px,25px)} 66%{transform:translate(20px,-10px)} }

  /* Subtle grid */
  .grid {
    position: fixed; inset: 0; pointer-events: none;
    background-image: 
      linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
    background-size: 80px 80px;
  }

  /* Sparkle particles */
  .sparkle {
    position: fixed;
    width: 4px; height: 4px;
    background: white;
    border-radius: 50%;
    pointer-events: none;
    opacity: 0;
    animation: sparkle 4s ease-in-out infinite;
  }
  @keyframes sparkle {
    0%, 100% { opacity: 0; transform: scale(0); }
    50% { opacity: 0.8; transform: scale(1); }
  }

  /* Main content */
  .splash {
    display: flex; flex-direction: column; align-items: center;
    z-index: 10;
    opacity: 0; transform: scale(0.85) translateY(20px);
    animation: splashIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards;
  }
  @keyframes splashIn { to { opacity:1; transform:scale(1) translateY(0); } }

  /* Premium Logo Container */
  .logo-container {
    position: relative;
    margin-bottom: 10vmin;
  }

  /* Outer glow ring */
  .outer-glow {
    position: absolute;
    inset: -40px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 60%);
    animation: outerGlow 4s ease-in-out infinite;
  }
  @keyframes outerGlow {
    0%,100%{ transform:scale(1); opacity:0.5; }
    50%{ transform:scale(1.2); opacity:0.8; }
  }

  /* Logo wrapper */
  .logo-outer {
    position: relative;
    width: 30vmin; height: 30vmin;
    min-width: 110px; min-height: 110px;
    max-width: 150px; max-height: 150px;
    animation: logoIn 1s cubic-bezier(0.34, 1.56, 0.64, 1) 0.5s both;
  }
  @keyframes logoIn {
    from { transform: scale(0.3) rotate(-20deg); opacity:0; }
    to { transform: scale(1) rotate(0deg); opacity:1; }
  }

  /* Premium glow effect */
  .logo-glow {
    position: absolute; inset: -25px;
    border-radius: 45px;
    background: radial-gradient(circle, rgba(59, 130, 246, 0.4) 0%, rgba(139, 92, 246, 0.2) 40%, transparent 70%);
    animation: glowPulse 3s ease-in-out 1.5s infinite;
    filter: blur(10px);
  }
  @keyframes glowPulse {
    0%,100%{ transform:scale(1); opacity:0.6; }
    50%{ transform:scale(1.15); opacity:1; }
  }

  /* Ripple rings */
  .ripple {
    position: absolute; inset: -15px;
    border-radius: 42px;
    border: 1.5px solid rgba(59, 130, 246, 0.5);
    animation: rippleOut 3s ease-out 2s infinite;
  }
  .ripple2 {
    position: absolute; inset: -15px;
    border-radius: 42px;
    border: 1px solid rgba(139, 92, 246, 0.4);
    animation: rippleOut 3s ease-out 2.5s infinite;
  }
  .ripple3 {
    position: absolute; inset: -15px;
    border-radius: 42px;
    border: 0.5px solid rgba(34, 197, 94, 0.3);
    animation: rippleOut 3s ease-out 3s infinite;
  }
  @keyframes rippleOut {
    0% { transform:scale(1); opacity:0.7; }
    100% { transform:scale(1.4); opacity:0; }
  }

  /* Glass morphism card for logo */
  .logo-box {
    width: 100%; height: 100%;
    border-radius: 36px;
    overflow: hidden;
    position: relative;
    backdrop-filter: blur(20px);
    box-shadow:
      0 25px 50px -12px rgba(0, 0, 0, 0.6),
      0 0 0 1px rgba(255, 255, 255, 0.1) inset,
      0 2px 0 rgba(255, 255, 255, 0.1) inset;
  }
  .logo-box::before {
    content: '';
    position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 50%);
    pointer-events: none;
  }
  .logo-box svg { width: 100%; height: 100%; display: block; }

  /* Title section */
  .title-wrap {
    height: 14vmin;
    min-height: 45px; max-height: 75px;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden;
    margin-bottom: 2vmin;
  }
  .title {
    font-family: 'Nunito', sans-serif;
    font-size: 11vmin;
    font-weight: 900;
    color: #fff;
    letter-spacing: -0.3px;
    display: flex; align-items: baseline;
    white-space: nowrap;
  }

  .letter {
    display: inline-block;
    max-width: 1.8em; overflow: hidden;
    transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .letter.space { max-width: 0.25em; transition: max-width 0.5s ease; }
  .letter.drop { color: rgba(255,255,255,0.3); }
  .letter.keep { color: rgba(255,255,255,0.95); }

  .animating .letter.drop {
    opacity: 0 !important;
    transform: translateY(25px) scale(0.5) !important;
    max-width: 0 !important;
    filter: blur(4px);
  }
  .animating .letter.space { max-width: 0 !important; opacity: 0 !important; }
  .animating .letter.keep {
    text-shadow: 0 0 40px rgba(59, 130, 246, 0.8), 0 0 80px rgba(139, 92, 246, 0.5);
  }

  .animating .letter[data-ch="M"] { color: #fff; text-shadow: 0 0 50px rgba(59, 130, 246, 1); }
  .animating .letter[data-ch="y"] { color: #93c5fd; }
  .animating .letter[data-ch="P"] { color: #fff; text-shadow: 0 0 50px rgba(139, 92, 246, 1); }
  .animating .letter[data-ch="g"] { color: #86efac; }

  /* Premium tagline */
  .tagline {
    font-family: 'Poppins', sans-serif;
    font-size: 2.3vmin;
    font-weight: 300;
    letter-spacing: 0.8vmin;
    color: rgba(255, 255, 255, 0.5);
    margin-bottom: 10vmin;
    opacity: 0;
    animation: fadeUp 0.8s ease 1.5s forwards;
  }
  @keyframes fadeUp {
    from { opacity:0; transform:translateY(15px); }
    to { opacity:1; transform:translateY(0); }
  }

  /* Premium loading bar */
  .loader-container {
    display: flex; flex-direction: column; align-items: center;
    gap: 12px;
    opacity: 0;
    animation: fadeUp 0.6s ease 1.9s forwards;
  }
  .bar-wrap {
    width: 40vmin; height: 4px;
    min-width: 140px;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 100px;
    overflow: hidden;
    position: relative;
    box-shadow: 0 0 20px rgba(59, 130, 246, 0.2);
  }
  .bar-wrap::before {
    content: '';
    position: absolute; inset: -1px;
    border-radius: 100px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    pointer-events: none;
  }
  .bar {
    height: 100%; width: 0%;
    background: linear-gradient(90deg, #3b82f6, #8b5cf6, #22c55e, #3b82f6);
    background-size: 300% 100%;
    border-radius: 100px;
    animation: fillBar 3s cubic-bezier(0.4, 0, 0.2, 1) 2.2s forwards, shimmer 2s linear infinite;
    box-shadow: 0 0 20px rgba(59, 130, 246, 0.5);
  }
  @keyframes fillBar { to { width: 100%; } }
  @keyframes shimmer { to { background-position: 300% 0; } }

  /* Loading dots */
  .dots {
    display: flex; gap: 6px;
  }
  .dot {
    width: 6px; height: 6px;
    background: rgba(255, 255, 255, 0.4);
    border-radius: 50%;
    animation: dotPulse 1.4s ease-in-out infinite;
  }
  .dot:nth-child(2) { animation-delay: 0.2s; }
  .dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes dotPulse {
    0%, 100% { transform: scale(1); opacity: 0.4; }
    50% { transform: scale(1.3); opacity: 1; }
  }

  /* Premium footer */
  .footer {
    position: fixed; bottom: 5vmin;
    display: flex; align-items: center; gap: 8px;
    opacity: 0;
    animation: fadeUp 0.5s ease 2.5s forwards;
  }
  .footer-line {
    width: 30px; height: 1px;
    background: rgba(255, 255, 255, 0.2);
  }
  .footer span {
    font-size: 1.8vmin;
    letter-spacing: 0.4vmin;
    color: rgba(255, 255, 255, 0.25);
    font-weight: 300;
  }

  /* Reflection effect */
  .reflection {
    position: absolute;
    bottom: -60%;
    left: 0; right: 0;
    height: 60%;
    background: linear-gradient(to bottom, rgba(255,255,255,0.03) 0%, transparent 100%);
    transform: scaleY(-1);
    filter: blur(8px);
    pointer-events: none;
  }
</style>
</head>
<body>

<div class="noise"></div>
<div class="grid"></div>
<div class="orb orb1"></div>
<div class="orb orb2"></div>
<div class="orb orb3"></div>
<div class="orb orb4"></div>

<!-- Sparkle particles -->
<div class="sparkle" style="top:15%;left:20%;animation-delay:0s"></div>
<div class="sparkle" style="top:25%;right:25%;animation-delay:0.8s"></div>
<div class="sparkle" style="top:60%;left:15%;animation-delay:1.6s"></div>
<div class="sparkle" style="top:70%;right:20%;animation-delay:2.4s"></div>
<div class="sparkle" style="top:40%;left:50%;animation-delay:0.4s"></div>
<div class="sparkle" style="top:35%;right:35%;animation-delay:1.2s"></div>
<div class="sparkle" style="top:80%;left:40%;animation-delay:2s"></div>
<div class="sparkle" style="top:10%;right:40%;animation-delay:2.8s"></div>

<div class="splash">

  <div class="logo-container">
    <div class="outer-glow"></div>
    <div class="logo-outer">
      <div class="logo-glow"></div>
      <div class="ripple"></div>
      <div class="ripple2"></div>
      <div class="ripple3"></div>
      <div class="logo-box">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="blueGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#3b8ef0"/>
              <stop offset="100%" stop-color="#1450c8"/>
            </linearGradient>
            <linearGradient id="greenGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#2dba5c"/>
              <stop offset="100%" stop-color="#1a7a3c"/>
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#blueGrad)"/>
          <polygon points="0,200 200,72 200,200" fill="url(#greenGrad)"/>
          <polygon points="0,200 200,72 200,80 4,200" fill="rgba(0,0,0,0.10)"/>
          <text x="16" y="148" font-family="'Nunito', sans-serif" font-weight="900" font-size="116" fill="white" letter-spacing="-8">PG</text>
        </svg>
        <div class="reflection"></div>
      </div>
    </div>
  </div>

  <div class="title-wrap">
    <div class="title" id="title"></div>
  </div>

  <p class="tagline">Smart PG Management</p>

  <div class="loader-container">
    <div class="bar-wrap">
      <div class="bar"></div>
    </div>
    <div class="dots">
      <div class="dot"></div>
      <div class="dot"></div>
      <div class="dot"></div>
    </div>
  </div>
</div>

<div class="footer">
  <div class="footer-line"></div>
  <span>VERSION 1.0</span>
  <div class="footer-line"></div>
</div>

<script>
  const source = "Manage your Pg";
  const keepIdx = new Set([0, 7, 12, 13]);
  const titleEl = document.getElementById('title');

  source.split('').forEach((ch, i) => {
    const span = document.createElement('span');
    if (ch === ' ') {
      span.classList.add('letter', 'space');
      span.innerHTML = '&nbsp;';
    } else {
      span.classList.add('letter', keepIdx.has(i) ? 'keep' : 'drop');
      span.dataset.ch = ch;
      span.textContent = ch;
    }
    titleEl.appendChild(span);
  });

  setTimeout(() => titleEl.classList.add('animating'), 2000);
</script>
</body>
</html>
`;

export default function SplashScreen({ onFinish }) {
  const webViewRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish?.();
    }, 5500);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a4e" />
      <WebView
        ref={webViewRef}
        source={{ html: HTML_CONTENT }}
        style={styles.webview}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        scalesPageToFit={false}
        bounces={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={["*"]}
        mixedContentMode="always"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1a4e",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
