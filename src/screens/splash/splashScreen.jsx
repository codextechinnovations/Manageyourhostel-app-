/**
 * MY Hostel — Premium Splash Screen
 * React Native / Expo  |  built-in Animated only, no reanimated
 *
 * Install:
 *   expo install expo-linear-gradient
 *
 * Usage (React Navigation):
 *   import SplashScreen from './SplashScreen';
 *   <SplashScreen navigation={navigation} />
 *
 * ⚠️  Update the logo require() path at the bottom to match your project.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  bg0:  '#0c2461',
  bg1:  '#0c2461',
  bg2:  '#0c2461',
  white: '#FFFFFF',
  w15:  'rgba(255,255,255,0.15)',
  w30:  'rgba(255,255,255,0.30)',
  w60:  'rgba(255,255,255,0.60)',
  w85:  'rgba(255,255,255,0.85)',
  orb1: 'rgba(100,180,255,0.18)',
  orb2: 'rgba(80,150,255,0.10)',
  orb3: 'rgba(30,200,80,0.08)',
};

const easeSin = Easing.inOut(Easing.sin);
const easeOut = Easing.out(Easing.cubic);
const easeIn  = Easing.in(Easing.cubic);

function timed(val, toValue, duration, easing = easeOut, delay = 0, native = true) {
  return Animated.timing(val, { toValue, duration, easing, useNativeDriver: native, delay });
}

// ─── CornerDot ────────────────────────────────────────────────────────────────
function CornerDot({ style, delay }) {
  const scale   = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([timed(scale,   1.5, 800, easeSin, delay), timed(scale,   0.8, 800, easeSin)]),
        Animated.sequence([timed(opacity, 0.9, 800, easeSin, delay), timed(opacity, 0.25, 800, easeSin)]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return <Animated.View style={[styles.dot, style, { opacity, transform: [{ scale }] }]} />;
}

// ─── Main SplashScreen ────────────────────────────────────────────────────────
export default function SplashScreen({ navigation }) {
  const [showLogo, setShowLogo] = useState(false);

  // "MANAGE YOUR Hostel" words
  const wordAnims = [0, 1, 2].map(() => ({
    opacity: useRef(new Animated.Value(0)).current,
    y:       useRef(new Animated.Value(30)).current,
  }));

  // "MY Hostel"
  const myHostelOpacity = useRef(new Animated.Value(0)).current;
  const myHostelScale   = useRef(new Animated.Value(0.9)).current;
  const myHostelY       = useRef(new Animated.Value(14)).current;

  // Logo
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale   = useRef(new Animated.Value(0.5)).current;
  const logoRot     = useRef(new Animated.Value(-12)).current;

  // Glow
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const glowScale   = useRef(new Animated.Value(1)).current;

  // Shimmer (non-native)
  const shimX = useRef(new Animated.Value(-160)).current;

  // Tagline
  const tagOpacity = useRef(new Animated.Value(0)).current;
  const tagY       = useRef(new Animated.Value(14)).current;

  // Underline (non-native)
  const lineWidth = useRef(new Animated.Value(0)).current;

  // Orbs (non-native ok — no layout impact)
  const orb1Scale = useRef(new Animated.Value(1)).current;
  const orb2Scale = useRef(new Animated.Value(1.15)).current;

  useEffect(() => {
    // Ambient orb breathing
    const orbLoop = Animated.loop(
      Animated.parallel([
        Animated.sequence([timed(orb1Scale, 1.4, 5500, easeSin), timed(orb1Scale, 1.0, 5500, easeSin)]),
        Animated.sequence([timed(orb2Scale, 1.0, 6800, easeSin), timed(orb2Scale, 1.3, 6800, easeSin)]),
      ]),
    );
    orbLoop.start();

    // ── TIMELINE ──────────────────────────────────────────────────────────
    // 0 ms    → "MANAGE YOUR Hostel" stagger in
    // 1500 ms → all words fade + drift up together (smooth exit)
    // 2100 ms → "MY Hostel" fades + scales in
    // 3200 ms → "MY Hostel" gently fades + drifts up out
    // 3700 ms → logo, glow, shimmer, tagline
    // 6800 ms → navigate to Login
    // ─────────────────────────────────────────────────────────────────────

    // Step 1 — words in (stagger)
    wordAnims.forEach(({ opacity, y }, i) => {
      Animated.parallel([
        timed(opacity, 1, 520, easeOut, i * 120),
        timed(y,       0, 520, easeOut, i * 120),
      ]).start();
    });

    // Step 2 — words out (uniform fade up)
    const t1 = setTimeout(() => {
      Animated.parallel(
        wordAnims.flatMap(({ opacity, y }) => [
          timed(opacity, 0,   420, easeIn),
          timed(y,      -22,  420, easeIn),
        ]),
      ).start();
    }, 1500);

    // Step 3 — "MY Hostel" in
    const t2 = setTimeout(() => {
      Animated.parallel([
        timed(myHostelOpacity, 1, 580, easeOut),
        timed(myHostelScale,   1, 580, easeOut),
        timed(myHostelY,       0, 580, easeOut),
      ]).start();
    }, 2100);

    // Step 4 — "MY Hostel" out (drift up gently before logo takes over)
    const t3 = setTimeout(() => {
      Animated.parallel([
        timed(myHostelOpacity, 0,   380, easeIn),
        timed(myHostelY,      -18,  380, easeIn),
      ]).start();
    }, 3200);

    // Step 5 — logo + tagline
    const t4 = setTimeout(() => {
      setShowLogo(true);

      // Logo swoops in with spring
      Animated.parallel([
        timed(logoOpacity, 1, 600, easeOut),
        Animated.spring(logoScale, { toValue: 1, useNativeDriver: true, damping: 16, stiffness: 85, mass: 1.1 }),
        Animated.spring(logoRot,   { toValue: 0, useNativeDriver: true, damping: 15, stiffness: 80, mass: 1   }),
      ]).start();

      // Glow pulse loop
      Animated.loop(
        Animated.parallel([
          Animated.sequence([timed(glowOpacity, 0.78, 1400, easeSin, 300), timed(glowOpacity, 0.20, 1400, easeSin)]),
          Animated.sequence([timed(glowScale,   1.25, 1400, easeSin, 300), timed(glowScale,   1.0,  1400, easeSin)]),
        ]),
      ).start();

      // Shimmer sweep
      const runShimmer = () => {
        shimX.setValue(-160);
        Animated.timing(shimX, {
          toValue: 160,
          duration: 640,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
          delay: 480,
        }).start(({ finished }) => { if (finished) setTimeout(runShimmer, 3000); });
      };
      runShimmer();

      // Tagline
      Animated.parallel([
        timed(tagOpacity, 1, 680, easeOut, 480),
        timed(tagY,       0, 680, easeOut, 480),
      ]).start();

      // Underline grow (non-native)
      timed(lineWidth, 262, 1100, easeOut, 820, false).start();
    }, 3700);

    // Step 6 — navigate to Login
    const tDone = setTimeout(() => {
      navigation?.replace('Login');
    }, 6800);

    return () => {
      [t1, t2, t3, t4, tDone].forEach(clearTimeout);
      orbLoop.stop();
    };
  }, []);

  const logoRotDeg = logoRot.interpolate({
    inputRange:  [-12, 0],
    outputRange: ['-12deg', '0deg'],
  });

  return (
    <View style={styles.root}>
      <StatusBar hidden />

      <LinearGradient
        colors={[C.bg0, C.bg1, C.bg2]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Ambient orbs */}
      <Animated.View style={[styles.orb1, { transform: [{ scale: orb1Scale }] }]} />
      <Animated.View style={[styles.orb2, { transform: [{ scale: orb2Scale }] }]} />
      <View style={styles.orb3} />

      <View style={styles.content}>

        {/* ── Fixed-height text zone — prevents layout jump on swap */}
        <View style={styles.textZone}>

          {/* "MANAGE YOUR Hostel" */}
          <View style={styles.wordsRow} pointerEvents="none">
            {['MANAGE', 'YOUR', 'Hostel'].map((word, i) => (
              <Animated.Text
                key={word}
                style={[
                  styles.wordText,
                  i > 0 && { marginLeft: 11 },
                  { opacity: wordAnims[i].opacity, transform: [{ translateY: wordAnims[i].y }] },
                ]}
              >
                {word}
              </Animated.Text>
            ))}
          </View>

          {/* "MY Hostel" — overlaid in same zone */}
          <Animated.Text
            style={[
              styles.myHostelText,
              { opacity: myHostelOpacity, transform: [{ scale: myHostelScale }, { translateY: myHostelY }] },
            ]}
          >
            MY Hostel
          </Animated.Text>

        </View>

        {/* ── Logo card */}
        {showLogo && (
          <Animated.View
            style={[
              styles.logoWrapper,
              { opacity: logoOpacity, transform: [{ scale: logoScale }, { rotate: logoRotDeg }] },
            ]}
          >
            <Animated.View
              style={[styles.glowHalo, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]}
            />

            <View style={styles.glassCard}>
              <Animated.View style={[styles.shimmer, { transform: [{ translateX: shimX }] }]} />
              <Image
                source={require('../../../assets/logo.png')} // ⚠️ update this path
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <CornerDot style={{ top: -7,    left: -7  }} delay={300} />
            <CornerDot style={{ bottom: -7, left: -7  }} delay={450} />
            <CornerDot style={{ top: -7,    right: -7 }} delay={600} />
            <CornerDot style={{ bottom: -7, right: -7 }} delay={750} />
          </Animated.View>
        )}

        {/* ── Tagline */}
        {showLogo && (
          <Animated.View
            style={[styles.taglineWrapper, { opacity: tagOpacity, transform: [{ translateY: tagY }] }]}
          >
            <Text style={styles.tagline}>Manage Your Hostel Business Effortlessly</Text>
            <Animated.View style={[styles.underline, { width: lineWidth }]} />
          </Animated.View>
        )}

      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg0 },

  orb1: {
    position: 'absolute', top: '10%', left: '-8%',
    width: 300, height: 300, borderRadius: 150,
    backgroundColor: C.orb1,
  },
  orb2: {
    position: 'absolute', bottom: '15%', right: '-10%',
    width: 260, height: 260, borderRadius: 130,
    backgroundColor: C.orb2,
  },
  orb3: {
    position: 'absolute', bottom: '4%', left: '28%',
    width: 190, height: 190, borderRadius: 95,
    backgroundColor: C.orb3,
  },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  // Fixed height keeps layout stable during text swap
  textZone: {
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },

  wordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
  },

  wordText: {
    fontSize: 32,
    fontFamily: 'Lato_900Black',
    color: C.white,
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },

  myHostelText: {
    position: 'absolute',
    fontSize: 42,
    fontFamily: 'Lato_900Black',
    color: C.white,
    letterSpacing: 10,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 6 },
    textShadowRadius: 16,
  },

  logoWrapper: {
    marginTop: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },

  glowHalo: {
    position: 'absolute',
    width: 200, height: 200, borderRadius: 52,
    backgroundColor: 'rgba(120,180,255,0.22)',
    shadowColor: '#5ab4ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 44,
  },

  glassCard: {
    width: 148, height: 148, borderRadius: 38,
    backgroundColor: C.w15,
    borderWidth: 1.2, borderColor: C.w30,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.45, shadowRadius: 30,
    elevation: 20,
  },

  shimmer: {
    position: 'absolute',
    top: 0, bottom: 0, width: 44,
    backgroundColor: 'rgba(255,255,255,0.20)',
    transform: [{ skewX: '-18deg' }],
    zIndex: 10,
  },

  logo: { width: 110, height: 110 },

  dot: {
    position: 'absolute',
    width: 9, height: 9, borderRadius: 4.5,
    backgroundColor: C.w60,
  },

  taglineWrapper: { marginTop: 38, alignItems: 'center' },

  tagline: {
    fontSize: 13,
    fontFamily: 'Lato_300Light',
    color: C.w85,
    letterSpacing: 1.8,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },

  underline: {
    height: 1, marginTop: 12,
    backgroundColor: C.w30,
    borderRadius: 1,
  },
});