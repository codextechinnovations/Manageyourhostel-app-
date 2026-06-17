import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

const Stack = createNativeStackNavigator();

// TODO: Move post-auth screens here and wire root navigator to conditionally render AuthNavigator / AppNavigator.
export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Placeholder" component={() => null} />
    </Stack.Navigator>
  );
}
