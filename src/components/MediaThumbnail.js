import React, { useCallback } from 'react';
import {
    View,
    TouchableOpacity,
    Image,
    Text,
    StyleSheet,
    Dimensions,
} from 'react-native';
import { colors, radius } from '../theme';

const { width } = Dimensions.get('window');
const COLUMNS = 3;
const GAP = 1.5;
const TILE_SIZE = (width - GAP * (COLUMNS + 1)) / COLUMNS;

const MediaThumbnail = ({ item, isSelected, isSelectionMode, onPress, onLongPress, onPlay }) => {
    const isVideo = item.node.type && item.node.type.startsWith('video');
    const duration = item.node.image?.playableDuration;

    const filename = (item.node.image?.filename || '').toLowerCase();
    const uriLower = (item.node.image?.uri || '').toLowerCase();
    const isMov = filename.endsWith('.mov') || uriLower.endsWith('.mov');
    const isMp4 = filename.endsWith('.mp4') || uriLower.endsWith('.mp4');

    const formatDuration = useCallback(secs => {
        if (!secs) return '';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    }, []);

    return (
        <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPress}
            onLongPress={onLongPress}
            style={[styles.container, isSelected && styles.containerSelected]}>
            <Image
                source={{ uri: item.node.image.uri }}
                style={styles.image}
                resizeMode="cover"
            />

            {isVideo && (
                <View style={styles.videoBadge}>
                    <Text style={styles.videoIcon}>▶</Text>
                    {duration ? (
                        <Text style={styles.duration}>{formatDuration(duration)}</Text>
                    ) : null}
                </View>
            )}

            {isMov && (
                <View style={styles.movBadge}>
                    <Text style={styles.movText}>MOV</Text>
                </View>
            )}

            {isMp4 && !isMov && (
                <View style={styles.mp4Badge}>
                    <Text style={styles.mp4Text}>MP4</Text>
                </View>
            )}

            {isSelectionMode && (
                <View
                    style={[
                        styles.selectionOverlay,
                        isSelected && styles.selectionOverlayActive,
                    ]}>
                    <View
                        style={[
                            styles.checkbox,
                            isSelected && styles.checkboxSelected,
                        ]}>
                        {isSelected && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                </View>
            )}

            {isSelectionMode && isSelected && isVideo && onPlay && (
                <TouchableOpacity
                    style={styles.playOverlayBtn}
                    onPress={onPlay}
                    activeOpacity={0.7}>
                    <Text style={styles.playOverlayIcon}>▶</Text>
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        width: TILE_SIZE,
        height: TILE_SIZE,
        margin: GAP / 2,
        backgroundColor: colors.card,
        borderRadius: 4,
        overflow: 'hidden',
    },
    containerSelected: {
        borderWidth: 2,
        borderColor: colors.accent,
        borderRadius: 6,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    videoBadge: {
        position: 'absolute',
        bottom: 5,
        left: 5,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.videoBadge,
        borderRadius: radius.sm,
        paddingHorizontal: 6,
        paddingVertical: 2,
        gap: 3,
    },
    videoIcon: {
        color: '#FFF',
        fontSize: 7,
    },
    duration: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '700',
    },
    movBadge: {
        position: 'absolute',
        top: 5,
        right: 5,
        backgroundColor: colors.movBadge,
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 2,
    },
    movText: {
        color: '#FFF',
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    mp4Badge: {
        position: 'absolute',
        top: 5,
        right: 5,
        backgroundColor: colors.success,
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 2,
    },
    mp4Text: {
        color: '#FFF',
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    selectionOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        padding: 6,
    },
    selectionOverlayActive: {
        backgroundColor: 'rgba(123,94,167,0.3)',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.85)',
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSelected: {
        backgroundColor: colors.accent,
        borderColor: colors.accent,
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
        elevation: 3,
    },
    checkmark: {
        color: colors.checkmark,
        fontSize: 14,
        fontWeight: '800',
    },
    playOverlayBtn: {
        position: 'absolute',
        bottom: 6,
        left: 6,
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: 'rgba(123,94,167,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.4,
        shadowRadius: 3,
        elevation: 4,
    },
    playOverlayIcon: {
        color: '#FFF',
        fontSize: 12,
        marginLeft: 2,
    },
});

export default React.memo(MediaThumbnail);
