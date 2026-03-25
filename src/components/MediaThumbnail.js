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

const EXT_COLORS = {
    mov: '#D4764E',
    mp4: '#4CAF80',
    avi: '#5C9BD4',
    mkv: '#D45C8A',
    wmv: '#8A5CD4',
    flv: '#D4C35C',
    webm: '#5CD4B8',
    m4v: '#6BAF4C',
    '3gp': '#AF834C',
    hevc: '#4C7AAF',
    jpg: '#4CAFCF',
    jpeg: '#4CAFCF',
    png: '#7BCF4C',
    heic: '#CF7B4C',
    heif: '#CF7B4C',
    gif: '#CF4C9A',
    bmp: '#9A9A9A',
    tiff: '#9ACF4C',
    webp: '#4CCF7B',
    raw: '#8A8A8A',
};

const getFileExt = (filename, uri) => {
    const fn = (filename || '').toLowerCase();
    const u = (uri || '').toLowerCase();
    const fromName = fn.split('.').pop();
    const fromUri = u.split('.').pop()?.split('?')[0];
    return fromName && fromName !== fn ? fromName : (fromUri || '');
};

const MediaThumbnail = ({ item, isSelected, isSelectionMode, onPress, onLongPress, onPlay }) => {
    const isVideo = item.node.type && item.node.type.startsWith('video');
    const isImage = item.node.type && item.node.type.startsWith('image');
    const duration = item.node.image?.playableDuration;

    const filename = item.node.image?.filename || '';
    const uri = item.node.image?.uri || '';
    const ext = getFileExt(filename, uri);
    const extColor = EXT_COLORS[ext] || (isVideo ? '#7B5EA7' : '#5C9BD4');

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

            {ext ? (
                <View style={[styles.extBadge, { backgroundColor: extColor }]}>
                    <Text style={styles.extText}>{ext.toUpperCase()}</Text>
                </View>
            ) : null}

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
    extBadge: {
        position: 'absolute',
        top: 5,
        right: 5,
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 2,
    },
    extText: {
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
