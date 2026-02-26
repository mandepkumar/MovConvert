import React from 'react';
import {
    View,
    StyleSheet,
    StatusBar,
    TouchableOpacity,
    Text,
} from 'react-native';
import ImageViewer from 'react-native-image-zoom-viewer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../theme';

const PhotoViewerScreen = ({ route, navigation }) => {
    const { uri } = route.params;
    const insets = useSafeAreaInsets();

    const images = [{ url: uri }];
    const filename = uri.split('/').pop();

    return (
        <View style={styles.root}>
            <StatusBar hidden />

            <ImageViewer
                imageUrls={images}
                enableSwipeDown
                onSwipeDown={() => navigation.goBack()}
                backgroundColor="#000"
                renderIndicator={() => null}
                saveToLocalByLongPress={false}
                renderHeader={() => (
                    <View style={[styles.header, { paddingTop: (insets.top || 16) + 4 }]}>
                        <TouchableOpacity
                            style={styles.backBtn}
                            onPress={() => navigation.goBack()}>
                            <Text style={styles.backIcon}>←</Text>
                        </TouchableOpacity>
                        <Text style={styles.filename} numberOfLines={1}>
                            {filename}
                        </Text>
                    </View>
                )}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.md,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 10,
        gap: spacing.sm,
    },
    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.12)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    backIcon: {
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
});

export default PhotoViewerScreen;
