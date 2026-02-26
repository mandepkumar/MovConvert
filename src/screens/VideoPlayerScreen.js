import React, { useState, useCallback, useEffect } from 'react';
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
import { VideoView, useVideoPlayer } from 'react-native-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import RNFS from 'react-native-fs';
import { colors, spacing, radius } from '../theme';

const Player = ({ videoUri, filename, isMovFile, originalUri, navigation }) => {
    const insets = useSafeAreaInsets();

    const [paused, setPaused] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [loading, setLoading] = useState(true);
    const [controlsVisible, setControlsVisible] = useState(true);
    const controlsTimer = React.useRef(null);
    const [muted, setMuted] = useState(false);
    const progressInterval = React.useRef(null);

    const player = useVideoPlayer(videoUri, p => {
        p.loop = false;
    });

    useEffect(() => {
        if (!player) return;

        const onStatusChange = player.addEventListener('onStatusChange', (status) => {
            if (status === 'readyToPlay') {
                try {
                    setDuration(player.duration);
                } catch (_) {}
                setLoading(false);
            }
        });

        const onEnd = player.addEventListener('onEnd', () => {
            setPaused(true);
            try { player.pause(); } catch (_) {}
        });

        const onError = player.addEventListener('onError', (err) => {
            console.error('[VideoPlayer] Error:', err);
            setLoading(false);
            Alert.alert('Playback Error', 'Cannot play this file.');
        });

        return () => {
            onStatusChange.remove();
            onEnd.remove();
            onError.remove();
        };
    }, [player]);

    useEffect(() => {
        if (!player) return;

        progressInterval.current = setInterval(() => {
            try {
                const t = player.currentTime;
                const d = player.duration;
                if (t >= 0) setCurrentTime(t);
                if (d > 0 && duration === 0) setDuration(d);
            } catch (_) {}
        }, 250);

        return () => {
            if (progressInterval.current) clearInterval(progressInterval.current);
        };
    }, [player, duration]);

    useEffect(() => {
        if (!player) return;
        try { player.muted = muted; } catch (_) {}
    }, [muted, player]);

    const formatTime = useCallback(secs => {
        if (!secs || secs < 0) return '0:00';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    }, []);

    const showControlsTemporarily = useCallback(() => {
        setControlsVisible(true);
        if (controlsTimer.current) clearTimeout(controlsTimer.current);
        controlsTimer.current = setTimeout(() => {
            if (!paused) setControlsVisible(false);
        }, 3000);
    }, [paused]);

    const handleSliderChange = useCallback(value => {
        if (player) {
            try { player.seekTo(value); } catch (_) {}
            setCurrentTime(value);
        }
        showControlsTemporarily();
    }, [player, showControlsTemporarily]);

    const skipSeconds = useCallback(secs => {
        if (player) {
            try { player.seekBy(secs); } catch (_) {}
            setCurrentTime(prev => Math.max(0, Math.min(duration, prev + secs)));
        }
        showControlsTemporarily();
    }, [player, duration, showControlsTemporarily]);

    const togglePlayPause = useCallback(() => {
        if (!player) return;
        try {
            if (paused) {
                player.play();
                setPaused(false);
            } else {
                player.pause();
                setPaused(true);
            }
        } catch (_) {}
        showControlsTemporarily();
    }, [player, paused, showControlsTemporarily]);

    return (
        <View style={styles.root}>
            <StatusBar hidden />
            <TouchableOpacity
                activeOpacity={1}
                style={StyleSheet.absoluteFill}
                onPress={showControlsTemporarily}>

                <VideoView
                    player={player}
                    style={styles.video}
                    resizeMode="contain"
                />

                {loading && (
                    <View style={styles.loaderOverlay}>
                        <ActivityIndicator size="large" color={colors.accent} />
                    </View>
                )}

                {controlsVisible && (
                    <View style={styles.controlsWrapper}>
                        <View style={[styles.topBar, { paddingTop: insets.top || 16 }]}>
                            <TouchableOpacity
                                style={styles.topIconBtn}
                                onPress={() => navigation.goBack()}>
                                <Text style={styles.backArrow}>←</Text>
                            </TouchableOpacity>

                            <Text style={styles.filename} numberOfLines={1}>
                                {filename}
                            </Text>

                            <TouchableOpacity
                                style={styles.topIconBtn}
                                onPress={() => setMuted(m => !m)}>
                                <Text style={styles.muteIcon}>{muted ? '🔇' : '🔊'}</Text>
                            </TouchableOpacity>

                            {isMovFile && (
                                <TouchableOpacity
                                    style={styles.convertChip}
                                    onPress={() => navigation.navigate('Convert', {
                                        items: [{ node: { image: { uri: originalUri, filename }, type: 'video/mov' } }],
                                    })}>
                                    <Text style={styles.convertChipText}>Convert to MP4</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <View style={styles.centerControls}>
                            <TouchableOpacity
                                style={styles.skipBtn}
                                onPress={() => skipSeconds(-10)}>
                                <Text style={styles.skipText}>-10s</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.playPauseBtn}
                                onPress={togglePlayPause}>
                                <Text style={styles.playPauseIcon}>
                                    {paused ? '▶' : '⏸'}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.skipBtn}
                                onPress={() => skipSeconds(10)}>
                                <Text style={styles.skipText}>+10s</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={[styles.bottomBar, { paddingBottom: insets.bottom || 16 }]}>
                            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
                            <Slider
                                style={styles.slider}
                                minimumValue={0}
                                maximumValue={duration || 1}
                                value={currentTime}
                                onValueChange={handleSliderChange}
                                minimumTrackTintColor={colors.accent}
                                maximumTrackTintColor="rgba(255,255,255,0.2)"
                                thumbTintColor={colors.accentLight}
                            />
                            <Text style={styles.timeText}>{formatTime(duration)}</Text>
                        </View>
                    </View>
                )}
            </TouchableOpacity>
        </View>
    );
};

const VideoPlayerScreen = ({ route, navigation }) => {
    const { uri } = route.params;
    const [resolvedUri, setResolvedUri] = useState(null);
    const tempFilePath = React.useRef(null);

    const filename = uri.split('/').pop();
    const isMovFile = filename?.toLowerCase().endsWith('.mov') ||
        uri?.toLowerCase().endsWith('.mov');

    useEffect(() => {
        let cancelled = false;

        const resolve = async () => {
            if (Platform.OS === 'ios' && uri.startsWith('ph://')) {
                try {
                    const dest = `${RNFS.CachesDirectoryPath}/playback_${Date.now()}_${(filename || 'video.mov').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                    await RNFS.copyAssetsVideoIOS(uri, dest);
                    tempFilePath.current = dest;
                    if (!cancelled) setResolvedUri('file://' + dest);
                } catch (err) {
                    console.error('[VideoPlayer] Failed to copy ph:// asset:', err);
                    if (!cancelled) {
                        Alert.alert('Error', 'Could not load this video.');
                        navigation.goBack();
                    }
                }
            } else {
                const resolved = uri.startsWith('file://') || uri.startsWith('http')
                    ? uri
                    : 'file://' + uri;
                if (!cancelled) setResolvedUri(resolved);
            }
        };

        resolve();

        return () => {
            cancelled = true;
            if (tempFilePath.current) {
                RNFS.unlink(tempFilePath.current).catch(() => {});
            }
        };
    }, [uri, filename, navigation]);

    if (!resolvedUri) {
        return (
            <View style={styles.root}>
                <StatusBar hidden />
                <View style={styles.loaderOverlay}>
                    <ActivityIndicator size="large" color={colors.accent} />
                    <Text style={styles.loadingText}>Preparing video...</Text>
                </View>
            </View>
        );
    }

    return (
        <Player
            videoUri={resolvedUri}
            filename={filename}
            isMovFile={isMovFile}
            originalUri={uri}
            navigation={navigation}
        />
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#000',
    },
    video: {
        flex: 1,
    },
    loaderOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        gap: 12,
    },
    loadingText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
    },
    controlsWrapper: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.sm,
        gap: spacing.sm,
    },
    topIconBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(0,0,0,0.4)',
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
    muteIcon: {
        fontSize: 18,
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
    centerControls: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: spacing.xl,
    },
    playPauseBtn: {
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: 'rgba(123,94,167,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 6,
    },
    playPauseIcon: {
        color: '#FFF',
        fontSize: 24,
    },
    skipBtn: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: radius.full,
        backgroundColor: 'rgba(255,255,255,0.12)',
    },
    skipText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '600',
    },
    bottomBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        gap: spacing.xs,
    },
    slider: {
        flex: 1,
        height: 40,
    },
    timeText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        fontWeight: '600',
        minWidth: 38,
        textAlign: 'center',
    },
});

export default VideoPlayerScreen;
