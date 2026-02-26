import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Platform,
} from 'react-native';
import { colors, spacing, radius, typography } from '../theme';

const SelectionBar = ({ selectedItems, onPlay, onConvert, onClear }) => {
    const count = selectedItems.length;
    const videoItems = selectedItems.filter(
        i => i.node.type && i.node.type.startsWith('video'),
    );
    const movItems = selectedItems.filter(i => {
        const fn = (i.node.image?.filename || '').toLowerCase();
        const uri = (i.node.image?.uri || '').toLowerCase();
        return fn.endsWith('.mov') || uri.endsWith('.mov');
    });

    return (
        <View style={styles.container}>
            <View style={styles.topRow}>
                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{count}</Text>
                </View>

                <View style={styles.info}>
                    <Text style={styles.label}>
                        {count === 1 ? '1 item selected' : `${count} items selected`}
                    </Text>
                    {movItems.length > 0 && (
                        <Text style={styles.movHint}>
                            {movItems.length} MOV {movItems.length === 1 ? 'file' : 'files'} ready to convert
                        </Text>
                    )}
                </View>

                <TouchableOpacity style={styles.clearBtn} onPress={onClear}>
                    <Text style={styles.clearText}>✕</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.actions}>
                {videoItems.length > 0 && (
                    <TouchableOpacity style={styles.btnPlay} onPress={onPlay}>
                        <Text style={styles.btnIcon}>▶</Text>
                        <Text style={styles.btnText}>Play</Text>
                    </TouchableOpacity>
                )}

                {movItems.length > 0 && (
                    <TouchableOpacity style={styles.btnConvert} onPress={onConvert}>
                        <Text style={styles.btnIcon}>⇄</Text>
                        <Text style={styles.btnConvertText}>
                            Convert {movItems.length} to MP4
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingHorizontal: spacing.md,
        paddingTop: spacing.md,
        paddingBottom: Platform.OS === 'ios' ? 34 : spacing.md,
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 12,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    countBadge: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.accent,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
        elevation: 4,
    },
    countText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '800',
    },
    info: {
        flex: 1,
        marginLeft: spacing.sm,
    },
    label: {
        ...typography.body,
        fontWeight: '600',
        fontSize: 14,
    },
    movHint: {
        ...typography.small,
        color: colors.movBadge,
        marginTop: 2,
    },
    clearBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    clearText: {
        color: colors.textSecondary,
        fontSize: 14,
        fontWeight: '600',
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    btnPlay: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: 12,
        borderRadius: radius.md,
        gap: 6,
    },
    btnConvert: {
        flex: 2,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.movBadge,
        paddingVertical: 12,
        borderRadius: radius.md,
        gap: 6,
        shadowColor: colors.movBadge,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    btnIcon: {
        color: '#FFF',
        fontSize: 14,
    },
    btnText: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
    },
    btnConvertText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '700',
    },
});

export default SelectionBar;
