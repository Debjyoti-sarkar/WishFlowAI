import React, { useEffect } from "react";
import { Image, StyleSheet } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";

/** In-app continuation of the native splash: logo pulses while the session is restored, then fades out. */
export function AnimatedSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const scale = useSharedValue(0.92);
  const opacity = useSharedValue(1);
  useEffect(() => {
    scale.value = withSequence(withTiming(1.04, { duration: 500, easing: Easing.out(Easing.cubic) }), withTiming(1, { duration: 300 }));
  }, [scale]);
  useEffect(() => {
    if (ready) opacity.value = withDelay(250, withTiming(0, { duration: 350 }, (f) => { if (f) runOnJS(onDone)(); }));
  }, [ready, opacity, onDone]);
  const container = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const logo = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.bg, container]} pointerEvents="none" accessibilityLabel="WishFlow AI is loading">
      <Animated.View style={logo}>
        <Image source={require("../../assets/splash-icon.png")} style={{ width: 240, height: 240 }} resizeMode="contain" />
      </Animated.View>
    </Animated.View>
  );
}
const styles = StyleSheet.create({ bg: { backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", zIndex: 100 } });
