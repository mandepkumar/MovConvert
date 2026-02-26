import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Platform,
    Alert,
    AppState,
} from 'react-native';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FFmpegKit, ReturnCode } from 'ffmpeg-kit-react-native';
import RNFS from 'react-native-fs';
import { colors, spacing, radius, typography } from '../theme';

const ConvertScreen = ({ route, navigation }) => {
    const { items } = route.params;
    const insets = useSafeAreaInsets();
    const isMounted = useRef(true);
    const activeSessionId = useRef(null);

    useEffect(() => {
        return () => { isMounted.current = false; };
    }, []);

    const [fileStates, setFileStates] = useState(
        items.map(item => ({
            uri: item.node.image.uri,
            name: item.node.image.filename || item.node.image.uri.split('/').pop(),
            status: 'pending',
            progress: 0,
            outputPath: null,
            statusText: 'Waiting',
        })),
    );
    const [converting, setConverting] = useState(false);
    const [allDone, setAllDone] = useState(false);

    const doneCount = fileStates.filter(f => f.status === 'done').length;
    const errorCount = fileStates.filter(f => f.status === 'error').length;

    const updateFile = useCallback((uri, updates) => {
        if (!isMounted.current) return;
        setFileStates(prev =>
            prev.map(f => (f.uri === uri ? { ...f, ...updates } : f)),
        );
    }, []);

    const copyToTemp = useCallback(async (uri, filename) => {
        const safeName = (filename || `temp_${Date.now()}.mov`).replace(/[^a-zA-Z0-9._-]/g, '_');
        const destPath = `${RNFS.CachesDirectoryPath}/convert_input_${Date.now()}_${safeName}`;

        if (Platform.OS === 'ios' && uri.startsWith('ph://')) {
            await RNFS.copyAssetsVideoIOS(uri, destPath);
            return destPath;
        }

        const srcPath = uri.replace('file://', '');
        await RNFS.copyFile(srcPath, destPath);
        return destPath;
    }, []);

    const cleanupFile = useCallback(async (path) => {
        try {
            const exists = await RNFS.exists(path);
            if (exists) await RNFS.unlink(path);
        } catch (_) {}
    }, []);

    const convertSingleFile = useCallback(async (file) => {
        const baseName = file.name.replace(/\.mov$/i, '');
        const outputPath = `${RNFS.CachesDirectoryPath}/${baseName}_${Date.now()}.mp4`;
        let tempInputPath = null;

        try {
            updateFile(file.uri, {
                status: 'converting',
                progress: 5,
                statusText: 'Copying to temp...',
            });

            tempInputPath = await copyToTemp(file.uri, file.name);

            const exists = await RNFS.exists(tempInputPath);
            if (!exists) throw new Error('Failed to copy file to temp location');

            const fileInfo = await RNFS.stat(tempInputPath);
            if (!fileInfo.size || fileInfo.size === 0) throw new Error('Temp file is empty');

            updateFile(file.uri, { progress: 10, statusText: 'Converting...' });

            const command = `-y -i "${tempInputPath}" -c:v copy -c:a copy -movflags +faststart "${outputPath}"`;

            return new Promise((resolve) => {
                FFmpegKit.executeAsync(
                    command,
                    async session => {
                        const returnCode = await session.getReturnCode();

                        if (ReturnCode.isSuccess(returnCode)) {
                            const outExists = await RNFS.exists(outputPath);
                            if (!outExists) {
                                updateFile(file.uri, {
                                    status: 'error',
                                    progress: 0,
                                    statusText: 'Output file missing',
                                });
                                await cleanupFile(tempInputPath);
                                resolve(false);
                                return;
                            }

                            const outInfo = await RNFS.stat(outputPath).catch(() => ({ size: 0 }));
                            if (outInfo.size < 1000) {
                                updateFile(file.uri, {
                                    status: 'error',
                                    progress: 0,
                                    statusText: 'Output too small',
                                });
                                await cleanupFile(outputPath);
                                await cleanupFile(tempInputPath);
                                resolve(false);
                                return;
                            }

                            try {
                                await CameraRoll.save(outputPath, { type: 'video' });
                            } catch (saveErr) {
                                console.warn('[Convert] Save to gallery failed:', saveErr);
                            }

                            updateFile(file.uri, {
                                status: 'done',
                                progress: 100,
                                outputPath,
                                statusText: 'Complete',
                            });
                            resolve(true);
                        } else {
                            const logs = await session.getLogsAsString();
                            console.error('[Convert] FFmpeg failed:', logs?.slice(-200));
                            updateFile(file.uri, {
                                status: 'error',
                                progress: 0,
                                statusText: 'Conversion failed',
                            });
                            await cleanupFile(outputPath);
                            resolve(false);
                        }

                        await cleanupFile(tempInputPath);
                    },
                    null,
                    statistics => {
                        if (!isMounted.current) return;
                        const processedMs = statistics.getTime?.() ?? 0;
                        if (processedMs > 0) {
                            const approxProgress = Math.min(95, 10 + (processedMs / 1000 / 60) * 85);
                            updateFile(file.uri, { progress: Math.round(approxProgress) });
                        }
                    },
                ).catch(err => {
                    console.error('[Convert] FFmpegKit error:', err);
                    updateFile(file.uri, {
                        status: 'error',
                        progress: 0,
                        statusText: 'FFmpeg error',
                    });
                    cleanupFile(tempInputPath);
                    cleanupFile(outputPath);
                    resolve(false);
                });
            });
        } catch (err) {
            console.error('[Convert] Exception:', err);
            updateFile(file.uri, {
                status: 'error',
                progress: 0,
                statusText: err.message || 'Error',
            });
            if (tempInputPath) await cleanupFile(tempInputPath);
            await cleanupFile(outputPath);
            return false;
        }
    }, [updateFile, copyToTemp, cleanupFile]);

    const convertAll = useCallback(async () => {
        setConverting(true);

        for (const file of fileStates) {
            if (file.status !== 'pending') continue;
            if (!isMounted.current) break;
            await convertSingleFile(file);
        }

        if (isMounted.current) {
            setConverting(false);
            setAllDone(true);
        }
    }, [fileStates, convertSingleFile]);

    const statusConfig = {
        pending: { icon: '⏳', color: colors.textSecondary },
        converting: { icon: '⚙️', color: colors.accentLight },
        done: { icon: '✅', color: colors.success },
        error: { icon: '❌', color: colors.danger },
    };

    const renderItem = ({ item, index }) => {
        const cfg = statusConfig[item.status];
        const outputName = item.name.replace(/\.mov$/i, '.mp4');

        return (
            <View style={[styles.fileCard, item.status === 'done' && styles.fileCardDone]}>
                <View style={styles.fileIndex}>
                    <Text style={styles.fileIndexText}>{index + 1}</Text>
                </View>

                <View style={styles.fileBody}>
                    <View style={styles.fileNameRow}>
                        <View style={styles.fromTag}>
                            <Text style={styles.fromTagText}>MOV</Text>
                        </View>
                        <Text style={styles.arrow}>→</Text>
                        <View style={styles.toTag}>
                            <Text style={styles.toTagText}>MP4</Text>
                        </View>
                    </View>
                    <Text style={styles.fileName} numberOfLines={1}>
                        {item.name}
                    </Text>

                    {(item.status === 'converting' || item.status === 'done') && (
                        <View style={styles.progressWrap}>
                            <View style={styles.progressBg}>
                                <View
                                    style={[
                                        styles.progressFill,
                                        item.status === 'done' && styles.progressDone,
                                        { width: `${item.progress}%` },
                                    ]}
                                />
                            </View>
                            <Text style={[
                                styles.progressText,
                                item.status === 'done' && { color: colors.success },
                            ]}>
                                {item.status === 'done' ? outputName : `${item.progress}%`}
                            </Text>
                        </View>
                    )}

                    {item.status === 'error' && (
                        <Text style={styles.errorText}>{item.statusText}</Text>
                    )}
                </View>

                <View style={styles.statusWrap}>
                    <Text style={styles.statusIcon}>{cfg.icon}</Text>
                    <Text style={[styles.statusLabel, { color: cfg.color }]}>
                        {item.statusText}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => {
                        if (converting) {
                            Alert.alert(
                                'Conversion in progress',
                                'Going back will not cancel the current file. Are you sure?',
                                [
                                    { text: 'Stay', style: 'cancel' },
                                    { text: 'Go Back', onPress: () => navigation.goBack() },
                                ],
                            );
                        } else {
                            navigation.goBack();
                        }
                    }}
                    style={styles.backBtn}>
                    <Text style={styles.backIcon}>←</Text>
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <Text style={typography.h2}>Convert to MP4</Text>
                    <Text style={styles.subtitle}>
                        {fileStates.length} {fileStates.length === 1 ? 'file' : 'files'} · Stream copy (no quality loss)
                    </Text>
                </View>
            </View>

            <View style={styles.safetyNote}>
                <Text style={styles.safetyIcon}>🛡️</Text>
                <Text style={styles.safetyText}>
                    Original files are never modified. Conversion works on a temporary copy.
                </Text>
            </View>

            <FlatList
                data={fileStates}
                keyExtractor={item => item.uri}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                ListHeaderComponent={
                    allDone ? (
                        <View style={styles.summaryCard}>
                            <Text style={styles.summaryIcon}>🎉</Text>
                            <Text style={styles.summaryTitle}>Conversion Complete</Text>
                            <Text style={styles.summaryBody}>
                                {doneCount} {doneCount === 1 ? 'file' : 'files'} converted
                                {errorCount > 0 && ` · ${errorCount} failed`}
                            </Text>
                            <Text style={styles.summaryHint}>
                                MP4 files saved to your Photos library
                            </Text>
                        </View>
                    ) : null
                }
            />

            <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
                {!allDone ? (
                    <TouchableOpacity
                        style={[styles.actionBtn, converting && styles.actionBtnDisabled]}
                        onPress={convertAll}
                        disabled={converting}
                        activeOpacity={0.85}>
                        <Text style={styles.actionBtnText}>
                            {converting
                                ? `Converting... (${doneCount}/${fileStates.length})`
                                : `Convert ${fileStates.length} ${fileStates.length === 1 ? 'File' : 'Files'}`}
                        </Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={styles.doneBtn}
                        onPress={() => navigation.popToTop()}
                        activeOpacity={0.85}>
                        <Text style={styles.doneBtnText}>Back to Gallery</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        gap: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.card,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backIcon: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '500',
    },
    headerCenter: {
        flex: 1,
    },
    subtitle: {
        ...typography.caption,
        marginTop: 2,
    },
    safetyNote: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: spacing.md,
        marginTop: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: 'rgba(76,175,128,0.08)',
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: 'rgba(76,175,128,0.2)',
        gap: spacing.sm,
    },
    safetyIcon: {
        fontSize: 16,
    },
    safetyText: {
        ...typography.caption,
        color: colors.success,
        flex: 1,
    },
    list: {
        padding: spacing.md,
        gap: spacing.sm,
    },
    summaryCard: {
        backgroundColor: colors.successSubtle,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: 'rgba(76,175,128,0.25)',
        padding: spacing.lg,
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    summaryIcon: {
        fontSize: 36,
        marginBottom: spacing.sm,
    },
    summaryTitle: {
        ...typography.h3,
        color: colors.success,
    },
    summaryBody: {
        ...typography.caption,
        marginTop: 4,
    },
    summaryHint: {
        ...typography.small,
        marginTop: spacing.xs,
    },
    fileCard: {
        backgroundColor: colors.card,
        borderRadius: radius.md,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    fileCardDone: {
        borderColor: 'rgba(76,175,128,0.3)',
    },
    fileIndex: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
    },
    fileIndexText: {
        ...typography.small,
        color: colors.textMuted,
    },
    fileBody: {
        flex: 1,
    },
    fileNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 4,
    },
    fromTag: {
        backgroundColor: 'rgba(212,118,78,0.2)',
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 1,
    },
    fromTagText: {
        fontSize: 10,
        fontWeight: '700',
        color: colors.movBadge,
    },
    arrow: {
        color: colors.textMuted,
        fontSize: 12,
    },
    toTag: {
        backgroundColor: colors.successSubtle,
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 1,
    },
    toTagText: {
        fontSize: 10,
        fontWeight: '700',
        color: colors.success,
    },
    fileName: {
        ...typography.body,
        fontWeight: '600',
        fontSize: 13,
    },
    errorText: {
        ...typography.small,
        color: colors.danger,
        marginTop: spacing.xs,
    },
    progressWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        gap: spacing.sm,
    },
    progressBg: {
        flex: 1,
        height: 4,
        backgroundColor: colors.border,
        borderRadius: radius.full,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.accentLight,
        borderRadius: radius.full,
    },
    progressDone: {
        backgroundColor: colors.success,
    },
    progressText: {
        ...typography.small,
        minWidth: 30,
    },
    statusWrap: {
        alignItems: 'center',
        gap: 4,
    },
    statusIcon: {
        fontSize: 20,
    },
    statusLabel: {
        fontSize: 10,
        fontWeight: '600',
    },
    footer: {
        paddingHorizontal: spacing.md,
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    actionBtn: {
        backgroundColor: colors.movBadge,
        borderRadius: radius.md,
        paddingVertical: 16,
        alignItems: 'center',
        shadowColor: colors.movBadge,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 4,
    },
    actionBtnDisabled: {
        opacity: 0.6,
    },
    actionBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },
    doneBtn: {
        backgroundColor: colors.accent,
        borderRadius: radius.md,
        paddingVertical: 16,
        alignItems: 'center',
    },
    doneBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },
});

export default ConvertScreen;
