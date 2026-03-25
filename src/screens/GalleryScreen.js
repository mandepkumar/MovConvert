import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    FlatList,
    Text,
    StyleSheet,
    StatusBar,
    ActivityIndicator,
    TouchableOpacity,
    Alert,
    Dimensions,
    Platform,
} from 'react-native';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MediaThumbnail from '../components/MediaThumbnail';
import SelectionBar from '../components/SelectionBar';
import { requestMediaPermissions } from '../utils/permissions';
import { colors, spacing, radius, typography } from '../theme';

const { width } = Dimensions.get('window');
const COLUMNS = 3;
const PAGE_SIZE = 60;

const FILTER_TABS = [
    { key: 'All', label: 'All' },
    { key: 'Photos', label: 'Photos' },
    { key: 'Videos', label: 'Videos' },
    { key: 'MOV', label: 'MOV' },
    { key: 'MP4', label: 'MP4' },
];

const isMovFile = item => {
    const filename = (item.node.image?.filename || '').toLowerCase();
    const uri = (item.node.image?.uri || '').toLowerCase();
    return filename.endsWith('.mov') || uri.endsWith('.mov');
};

const isMp4File = item => {
    const filename = (item.node.image?.filename || '').toLowerCase();
    const uri = (item.node.image?.uri || '').toLowerCase();
    return filename.endsWith('.mp4') || uri.endsWith('.mp4');
};

const GalleryScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();

    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasNextPage, setHasNextPage] = useState(true);
    const [endCursor, setEndCursor] = useState(null);
    const [permissionGranted, setPermissionGranted] = useState(false);

    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState(new Set());
    const selectedItems = photos.filter(p => selectedIds.has(p.node.image.uri));

    const [filter, setFilter] = useState('All');

    useEffect(() => {
        (async () => {
            const granted = await requestMediaPermissions();
            setPermissionGranted(granted);
            if (granted) {
                loadMedia(null, 'All');
            } else {
                setLoading(false);
            }
        })();
    }, []);

    const loadMedia = useCallback(async (cursor, activeFilter) => {
        try {
            let type;
            if (activeFilter === 'Photos') type = 'Photos';
            else if (activeFilter === 'Videos' || activeFilter === 'MOV' || activeFilter === 'MP4') type = 'Videos';
            else type = 'All';

            const needsClientFilter = activeFilter === 'MOV' || activeFilter === 'MP4';
            const result = await CameraRoll.getPhotos({
                first: needsClientFilter ? PAGE_SIZE * 2 : PAGE_SIZE,
                after: cursor ?? undefined,
                assetType: type,
                include: ['filename', 'fileSize', 'playableDuration', 'orientation'],
            });

            let newPhotos = result.edges;
            if (activeFilter === 'MOV') {
                newPhotos = newPhotos.filter(isMovFile);
            } else if (activeFilter === 'MP4') {
                newPhotos = newPhotos.filter(isMp4File);
            }

            setPhotos(prev => (cursor ? [...prev, ...newPhotos] : newPhotos));
            setHasNextPage(result.page_info.has_next_page);
            setEndCursor(result.page_info.end_cursor);
        } catch (err) {
            console.error('[Gallery] Load error:', err);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, []);

    useEffect(() => {
        if (!permissionGranted) return;
        setLoading(true);
        setPhotos([]);
        setEndCursor(null);
        setHasNextPage(true);
        loadMedia(null, filter);
    }, [filter, permissionGranted]);

    const handleLoadMore = useCallback(() => {
        if (loadingMore || !hasNextPage || loading) return;
        setLoadingMore(true);
        loadMedia(endCursor, filter);
    }, [loadingMore, hasNextPage, loading, endCursor, filter]);

    const toggleSelect = useCallback(item => {
        const key = item.node.image.uri;
        setSelectedIds(prev => {
            const next = new Set(prev);
            next.has(key) ? next.delete(key) : next.add(key);
            return next;
        });
    }, []);

    const clearSelection = useCallback(() => {
        setSelectionMode(false);
        setSelectedIds(new Set());
    }, []);

    const [refreshing, setRefreshing] = useState(false);

    const handleRefresh = useCallback(() => {
        setRefreshing(true);
        setPhotos([]);
        setEndCursor(null);
        setHasNextPage(true);
        clearSelection();
        loadMedia(null, filter);
        setTimeout(() => setRefreshing(false), 600);
    }, [filter, clearSelection, loadMedia]);

    const selectAll = useCallback(() => {
        const allKeys = photos.map(p => p.node.image.uri);
        setSelectedIds(new Set(allKeys));
    }, [photos]);

    const handleItemPress = useCallback(
        item => {
            if (selectionMode) {
                toggleSelect(item);
                return;
            }
            const isVideo = item.node.type && item.node.type.startsWith('video');
            if (isVideo) {
                navigation.navigate('VideoPlayer', { uri: item.node.image.uri });
            } else {
                navigation.navigate('PhotoViewer', { uri: item.node.image.uri });
            }
        },
        [selectionMode, toggleSelect, navigation],
    );

    const handleLongPress = useCallback(
        item => {
            if (!selectionMode) {
                setSelectionMode(true);
            }
            toggleSelect(item);
        },
        [selectionMode, toggleSelect],
    );

    const handlePlaySelected = useCallback(() => {
        const videos = selectedItems.filter(
            i => i.node.type && i.node.type.startsWith('video'),
        );
        if (videos.length === 0) return;
        navigation.navigate('VideoPlayer', { uri: videos[0].node.image.uri });
    }, [selectedItems, navigation]);

    const handleConvertSelected = useCallback(() => {
        const movFiles = selectedItems.filter(isMovFile);
        if (movFiles.length === 0) {
            Alert.alert('No MOV Files', 'Please select .mov video files to convert.');
            return;
        }
        navigation.navigate('Convert', { items: movFiles });
        clearSelection();
    }, [selectedItems, navigation, clearSelection]);

    const handlePlayItem = useCallback(
        item => {
            navigation.navigate('VideoPlayer', { uri: item.node.image.uri });
        },
        [navigation],
    );

    const renderItem = useCallback(
        ({ item }) => (
            <MediaThumbnail
                item={item}
                isSelected={selectedIds.has(item.node.image.uri)}
                isSelectionMode={selectionMode}
                onPress={() => handleItemPress(item)}
                onLongPress={() => handleLongPress(item)}
                onPlay={() => handlePlayItem(item)}
            />
        ),
        [selectedIds, selectionMode, handleItemPress, handleLongPress, handlePlayItem],
    );

    const keyExtractor = useCallback(item => item.node.image.uri, []);

    const ListFooter = () =>
        loadingMore ? (
            <View style={styles.footerLoader}>
                <ActivityIndicator color={colors.accent} size="small" />
                <Text style={styles.footerText}>Loading more...</Text>
            </View>
        ) : null;

    if (!permissionGranted && !loading) {
        return (
            <View style={[styles.center, { paddingTop: insets.top }]}>
                <StatusBar barStyle="light-content" backgroundColor={colors.background} />
                <View style={styles.permCard}>
                    <Text style={styles.permIcon}>📷</Text>
                    <Text style={styles.permTitle}>Photo Access Required</Text>
                    <Text style={styles.permBody}>
                        Allow photo library access to browse and manage your media files.
                    </Text>
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <StatusBar barStyle="light-content" backgroundColor={colors.background} />

            <View style={styles.header}>
                <View>
                    <Text style={typography.h1}>MovConvert</Text>
                    {selectionMode && selectedIds.size > 0 && (
                        <Text style={styles.selectionCount}>
                            {selectedIds.size} selected
                        </Text>
                    )}
                </View>
                <View style={styles.headerActions}>
                    {selectionMode ? (
                        <>
                            <TouchableOpacity
                                onPress={selectAll}
                                style={styles.headerBtn}>
                                <Text style={styles.headerBtnText}>Select All</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={clearSelection}
                                style={styles.headerBtnCancel}>
                                <Text style={styles.cancelText}>Cancel</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                        <>
                            <TouchableOpacity
                                onPress={handleRefresh}
                                disabled={refreshing}
                                style={[styles.refreshBtn, refreshing && { opacity: 0.5 }]}>
                                <Text style={styles.refreshIcon}>↻</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => setSelectionMode(true)}
                                style={styles.headerBtn}>
                                <Text style={styles.headerBtnText}>Select</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>

            <View style={styles.tabs}>
                {FILTER_TABS.map(tab => {
                    const active = filter === tab.key;
                    const isMov = tab.key === 'MOV';
                    const isMp4 = tab.key === 'MP4';
                    return (
                        <TouchableOpacity
                            key={tab.key}
                            style={[
                                styles.tab,
                                active && styles.tabActive,
                                isMov && !active && styles.tabMov,
                                isMov && active && styles.tabMovActive,
                                isMp4 && !active && styles.tabMp4,
                                isMp4 && active && styles.tabMp4Active,
                            ]}
                            onPress={() => {
                                setFilter(tab.key);
                                clearSelection();
                            }}>
                            <Text
                                style={[
                                    styles.tabText,
                                    active && styles.tabTextActive,
                                ]}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {filter === 'MOV' && (
                <View style={styles.movBanner}>
                    <Text style={styles.movBannerText}>
                        Showing .mov files only — select to convert to MP4
                    </Text>
                </View>
            )}

            {filter === 'MP4' && (
                <View style={styles.mp4Banner}>
                    <Text style={styles.mp4BannerText}>
                        Showing .mp4 files only
                    </Text>
                </View>
            )}

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.accent} />
                    <Text style={[typography.caption, { marginTop: 14 }]}>
                        Loading media...
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={photos}
                    renderItem={renderItem}
                    keyExtractor={keyExtractor}
                    numColumns={COLUMNS}
                    contentContainerStyle={
                        selectionMode && selectedIds.size > 0
                            ? styles.listWithBar
                            : { paddingBottom: insets.bottom + 8 }
                    }
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={<ListFooter />}
                    ListEmptyComponent={
                        <View style={styles.emptyWrap}>
                            <Text style={styles.emptyIcon}>
                                {filter === 'MOV' || filter === 'MP4' ? '🎞' : '📁'}
                            </Text>
                            <Text style={styles.emptyTitle}>
                                {filter === 'MOV'
                                    ? 'No MOV files found'
                                    : filter === 'MP4'
                                        ? 'No MP4 files found'
                                        : 'No media found'}
                            </Text>
                            <Text style={styles.emptyBody}>
                                {filter === 'MOV'
                                    ? 'Your library doesn\'t contain any .mov video files.'
                                    : filter === 'MP4'
                                        ? 'Your library doesn\'t contain any .mp4 video files.'
                                        : 'Your media library appears to be empty.'}
                            </Text>
                        </View>
                    }
                    removeClippedSubviews={Platform.OS === 'android'}
                    maxToRenderPerBatch={12}
                    initialNumToRender={18}
                    windowSize={10}
                />
            )}

            {selectionMode && selectedIds.size > 0 && (
                <SelectionBar
                    selectedItems={selectedItems}
                    onPlay={handlePlaySelected}
                    onConvert={handleConvertSelected}
                    onClear={clearSelection}
                />
            )}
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
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xs,
    },
    selectionCount: {
        ...typography.caption,
        color: colors.accentLight,
        marginTop: 2,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    refreshBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    refreshIcon: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '600',
    },
    headerBtn: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: radius.full,
        backgroundColor: colors.accentSubtle,
        borderWidth: 1,
        borderColor: colors.accent,
    },
    headerBtnText: {
        color: colors.accentLight,
        fontSize: 13,
        fontWeight: '600',
    },
    headerBtnCancel: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: radius.full,
        backgroundColor: colors.dangerSubtle,
        borderWidth: 1,
        borderColor: colors.danger,
    },
    cancelText: {
        color: colors.danger,
        fontSize: 13,
        fontWeight: '600',
    },
    tabs: {
        flexDirection: 'row',
        paddingHorizontal: spacing.md,
        gap: spacing.xs,
        marginBottom: spacing.sm,
        marginTop: spacing.xs,
    },
    tab: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: radius.full,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
    },
    tabActive: {
        backgroundColor: colors.accent,
        borderColor: colors.accent,
    },
    tabMov: {
        borderColor: colors.movBadge,
        backgroundColor: 'rgba(212,118,78,0.1)',
    },
    tabMovActive: {
        backgroundColor: colors.movBadge,
        borderColor: colors.movBadge,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    tabTextActive: {
        color: '#FFF',
    },
    tabMp4: {
        borderColor: colors.success,
        backgroundColor: 'rgba(76,175,128,0.1)',
    },
    tabMp4Active: {
        backgroundColor: colors.success,
        borderColor: colors.success,
    },
    movBanner: {
        marginHorizontal: spacing.md,
        marginBottom: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: 'rgba(212,118,78,0.1)',
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: 'rgba(212,118,78,0.25)',
    },
    movBannerText: {
        ...typography.caption,
        color: colors.movBadge,
    },
    mp4Banner: {
        marginHorizontal: spacing.md,
        marginBottom: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: 'rgba(76,175,128,0.08)',
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: 'rgba(76,175,128,0.2)',
    },
    mp4BannerText: {
        ...typography.caption,
        color: colors.success,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
    },
    permCard: {
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
    },
    permIcon: {
        fontSize: 64,
        marginBottom: spacing.md,
    },
    permTitle: {
        ...typography.h2,
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    permBody: {
        ...typography.body,
        textAlign: 'center',
        color: colors.textSecondary,
        lineHeight: 22,
    },
    footerLoader: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
        gap: spacing.sm,
    },
    footerText: {
        ...typography.caption,
    },
    listWithBar: {
        paddingBottom: 110,
    },
    emptyWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 120,
        paddingHorizontal: spacing.xl,
    },
    emptyIcon: {
        fontSize: 56,
        marginBottom: spacing.md,
    },
    emptyTitle: {
        ...typography.h2,
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    emptyBody: {
        ...typography.body,
        textAlign: 'center',
        color: colors.textSecondary,
        lineHeight: 22,
    },
});

export default GalleryScreen;
