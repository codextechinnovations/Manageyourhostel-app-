import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const ComingSoonScreen = ({ navigation, route }) => {
  const { featureName = 'This feature' } = route?.params || {};
  const shimmerAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [shimmerAnim]);

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-width, width],
  });

  return (
    <LinearGradient
      colors={['#0c2461', '#0e7490', '#0c2461']}
      style={styles.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <View style={styles.glow} />

      <View style={styles.container}>
        <View style={styles.card}>
          {/* pill label */}
          <View style={styles.pill}>
            <View style={styles.pillDot} />
            <Text style={styles.pillText}>Coming soon</Text>
          </View>

          <Text style={styles.title}>
            {featureName} is almost ready
          </Text>

          <Text style={styles.subtitle}>
            We are finalizing a more seamless and secure experience before
            opening this capability in your workspace.
          </Text>

          {/* progress row */}
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>Status</Text>
            <Text style={styles.progressValue}>In final review · 80%</Text>
          </View>

          {/* progress bar with shimmer */}
          <View style={styles.progressTrack}>
            <View style={styles.progressFill}>
              <Animated.View
                style={[
                  styles.shimmer,
                  {
                    transform: [{ translateX: shimmerTranslate }],
                  },
                ]}
              />
            </View>
          </View>

          <Text style={styles.helperText}>
            You will see this feature automatically once it is live.
          </Text>

          {/* actions */}
          <View style={styles.actionsRow}>
            <Pressable
              style={styles.primaryButton}
              onPress={() => {
                // hook: open feedback / notify-me flow later
              }}
            >
              <Text style={styles.primaryButtonText}>Notify me when live</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation?.goBack && navigation.goBack()}
            >
              <Text style={styles.secondaryText}>Back to dashboard</Text>
            </Pressable>
          </View>

          {/* bottom meta */}
          <View style={styles.footerRow}>
            <View style={styles.dot} />
            <Text style={styles.footerText}>Secure · Reliable · Effortless</Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  glow: {
    position: 'absolute',
    top: -120,
    left: -40,
    right: -40,
    height: 260,
    borderRadius: 260,
    backgroundColor: 'rgba(148, 163, 253, 0.28)',
    opacity: 0.7,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    paddingVertical: 26,
    paddingHorizontal: 22,
    borderRadius: 24,
    backgroundColor:
      Platform.OS === 'ios'
        ? 'rgba(15, 23, 42, 0.55)'
        : 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 253, 0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 16,
  },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(30, 64, 175, 0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
    marginRight: 6,
  },
  pillText: {
    fontSize: 12,
    color: '#e5e7eb',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 22,
    color: '#f9fafb',
    fontWeight: '600',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#cbd5f5',
    lineHeight: 21,
    marginBottom: 22,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    color: '#9ca3af',
  },
  progressValue: {
    fontSize: 13,
    color: '#e5e7eb',
    fontWeight: '500',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    width: '80%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#4f46e5', // plain color for native; gradient can be done with another LinearGradient if needed
  },
  shimmer: {
    position: 'absolute',
    left: 0,
    width: width / 2,
    height: '100%',
    backgroundColor: 'rgba(239, 246, 255, 0.25)',
  },
  helperText: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 18,
  },
  actionsRow: {
    gap: 10,
    marginBottom: 10,
  },
  primaryButton: {
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 13,
    color: '#f9fafb',
    fontWeight: '500',
  },
  secondaryText: {
    fontSize: 12,
    color: '#a5b4fc',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  footerRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#a5b4fc',
    marginRight: 6,
  },
  footerText: {
    fontSize: 11,
    color: '#9ca3af',
  },
});

export default ComingSoonScreen;