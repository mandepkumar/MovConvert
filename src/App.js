import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SplashScreen from './screens/SplashScreen';
import GalleryScreen from './screens/GalleryScreen';
import PhotoViewerScreen from './screens/PhotoViewerScreen';
import VideoPlayerScreen from './screens/VideoPlayerScreen';
import ConvertScreen from './screens/ConvertScreen';
import { colors } from './theme';

const Stack = createNativeStackNavigator();

export default function App() {
    const [splashDone, setSplashDone] = useState(false);

    if (!splashDone) {
        return (
            <SafeAreaProvider>
                <SplashScreen onFinish={() => setSplashDone(true)} />
            </SafeAreaProvider>
        );
    }

    return (
        <SafeAreaProvider>
            <NavigationContainer>
                <Stack.Navigator
                    initialRouteName="Gallery"
                    screenOptions={{
                        headerShown: false,
                        animation: 'fade_from_bottom',
                        contentStyle: { backgroundColor: colors.background },
                    }}>
                    <Stack.Screen name="Gallery" component={GalleryScreen} />
                    <Stack.Screen
                        name="PhotoViewer"
                        component={PhotoViewerScreen}
                        options={{ animation: 'fade' }}
                    />
                    <Stack.Screen
                        name="VideoPlayer"
                        component={VideoPlayerScreen}
                        options={{ animation: 'fade' }}
                    />
                    <Stack.Screen
                        name="Convert"
                        component={ConvertScreen}
                        options={{ animation: 'slide_from_right' }}
                    />
                </Stack.Navigator>
            </NavigationContainer>
        </SafeAreaProvider>
    );
}
