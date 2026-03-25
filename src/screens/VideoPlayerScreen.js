import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    StyleSheet,
    StatusBar,
    TouchableOpacity,
    Text,
    ActivityIndicator,
    Alert,
    Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RNFS from 'react-native-fs';
import { colors, spacing, radius } from '../theme';

const VideoPlayerScreen = ({ route, navigation }) => {
    const { uri } = route.params;
    const insets = useSafeAreaInsets();
    const [resolvedUri, setResolvedUri] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const tempFilePath = useRef(null);

    const filename = uri.split('/').pop();
    const isMovFile = filename?.toLowerCase().endsWith('.mov') ||
        uri?.toLowerCase().endsWith('.mov');

    useEffect(() => {
        let cancelled = false;

        const resolve = async () => {
            try {
                if (Platform.OS === 'ios' && uri.startsWith('ph://')) {
                    const ext = filename?.split('.').pop()?.toLowerCase() || 'mov';
                    const safeName = `playback_${Date.now()}.${ext}`;
                    const dest = `${RNFS.CachesDirectoryPath}/${safeName}`;
                    await RNFS.copyAssetsVideoIOS(uri, dest);
                    const exists = await RNFS.exists(dest);
                    if (!exists) throw new Error('Copy failed');
                    tempFilePath.current = dest;
                    if (!cancelled) setResolvedUri('file://' + dest);
                } else {
                    const resolved = uri.startsWith('file://') || uri.startsWith('http')
                        ? uri
                        : 'file://' + uri;
                    if (!cancelled) setResolvedUri(resolved);
                }
            } catch (err) {
                console.error('[VideoPlayer] Resolve failed:', err);
                if (!cancelled) setError(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        resolve();

        return () => {
            cancelled = true;
            if (tempFilePath.current) {
                RNFS.unlink(tempFilePath.current).catch(() => {});
            }
        };
    }, [uri, filename]);

    const videoHtml = resolvedUri ? `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
  video {
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #000;
  }
</style>
</head>
<body>
<video
  src="${resolvedUri}"
  controls
  autoplay
  playsinline
  webkit-playsinline
></video>
</body>
</html>` : '';

    if (error) {
        return (
            <View style={styles.root}>
                <StatusBar hidden />
                <View style={styles.centerWrap}>
                    <Text style={styles.errorIcon}>⚠️</Text>
                    <Text style={styles.errorText}>Could not load this video</Text>
                    <TouchableOpacity style={styles.errorBtn} onPress={() => navigation.goBack()}>
                        <Text style={styles.errorBtnText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    if (loading || !resolvedUri) {
        return (
            <View style={styles.root}>
                <StatusBar hidden />
                <View style={styles.centerWrap}>
                    <ActivityIndicator size="large" color={colors.accent} />
                    <Text style={styles.loadingText}>Preparing video...</Text>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.root}>
            <StatusBar hidden />

            <View style={[styles.topBar, { paddingTop: insets.top || 16 }]}>
                <TouchableOpacity
                    style={styles.topIconBtn}
                    onPress={() => navigation.goBack()}>
                    <Text style={styles.backArrow}>←</Text>
                </TouchableOpacity>

                <Text style={styles.filename} numberOfLines={1}>
                    {filename}
                </Text>

                {isMovFile && (
                    <TouchableOpacity
                        style={styles.convertChip}
                        onPress={() => navigation.navigate('Convert', {
                            items: [{ node: { image: { uri, filename }, type: 'video/mov' } }],
                        })}>
                        <Text style={styles.convertChipText}>Convert to MP4</Text>
                    </TouchableOpacity>
                )}
            </View>

            <WebView
                source={{ html: videoHtml }}
                style={styles.webview}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                allowsFullscreenVideo={true}
                javaScriptEnabled={true}
                scrollEnabled={false}
                bounces={false}
                originWhitelist={['*']}
                allowFileAccess={true}
                allowFileAccessFromFileURLs={true}
                allowUniversalAccessFromFileURLs={true}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#000',
    },
    webview: {
        flex: 1,
        backgroundColor: '#000',
    },
    centerWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
    },
    errorIcon: {
        fontSize: 48,
        marginBottom: 8,
    },
    errorText: {
        color: colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
    errorBtn: {
        marginTop: 16,
        backgroundColor: colors.accent,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: radius.md,
    },
    errorBtnText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '700',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.sm,
        gap: spacing.sm,
        backgroundColor: 'rgba(0,0,0,0.8)',
        zIndex: 10,
    },
    topIconBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.12)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    backArrow: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '600',
    },
    filename: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '500',
        flex: 1,
    },
    convertChip: {
        backgroundColor: colors.movBadge,
        borderRadius: radius.full,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    convertChipText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
});

export default VideoPlayerScreen;
