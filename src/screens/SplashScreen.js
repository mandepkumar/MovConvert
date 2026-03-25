import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    Image,
    StyleSheet,
    Animated,
    StatusBar,
} from 'react-native';
import { colors } from '../theme';

const appLogo = require('../assets/app_logo.png');

const SplashScreen = ({ onFinish }) => {
    const logoScale = useRef(new Animated.Value(0.3)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const titleOpacity = useRef(new Animated.Value(0)).current;
    const titleTranslateY = useRef(new Animated.Value(12)).current;
    const taglineOpacity = useRef(new Animated.Value(0)).current;
    const containerOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.sequence([
            Animated.parallel([
                Animated.spring(logoScale, {
                    toValue: 1,
                    tension: 12,
                    friction: 6,
                    useNativeDriver: true,
                }),
                Animated.timing(logoOpacity, {
                    toValue: 1,
                    duration: 500,
                    useNativeDriver: true,
                }),
            ]),
            Animated.parallel([
                Animated.timing(titleOpacity, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
                Animated.timing(titleTranslateY, {
                    toValue: 0,
                    duration: 400,
                    useNativeDriver: true,
                }),
            ]),
            Animated.timing(taglineOpacity, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.delay(900),
            Animated.timing(containerOpacity, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
            }),
        ]).start(() => onFinish());
    }, []);

    return (
        <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
            <StatusBar barStyle="light-content" backgroundColor={colors.background} />

            <View style={styles.glowCircle} />

            <Animated.View
                style={[
                    styles.logoWrap,
                    { opacity: logoOpacity, transform: [{ scale: logoScale }] },
                ]}>
                <Image
                    source={appLogo}
                    style={styles.logoImage}
                    resizeMode="cover"
                />
            </Animated.View>

            <Animated.Text
                style={[
                    styles.title,
                    { opacity: titleOpacity, transform: [{ translateY: titleTranslateY }] },
                ]}>
                MovConvert
            </Animated.Text>

            <Animated.Text style={[styles.tagline, { opacity: taglineOpacity }]}>
                VIEW  ·  CONVERT  ·  MANAGE
            </Animated.Text>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    glowCircle: {
        position: 'absolute',
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: colors.accentGlow,
    },
    logoWrap: {
        marginBottom: 28,
        width: 120,
        height: 120,
        borderRadius: 28,
        overflow: 'hidden',
    },
    logoImage: {
        width: 120,
        height: 120,
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: colors.text,
        letterSpacing: -0.5,
    },
    tagline: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textSecondary,
        marginTop: 10,
        letterSpacing: 3,
    },
});

export default SplashScreen;
