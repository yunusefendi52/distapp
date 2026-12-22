import * as jose from 'jose'

export const getAllowedExtsFromOstype = (osType?: OsType): string => {
    switch (osType) {
        case 'android':
            return '.apk,.aab';
        case 'ios':
            return '.ipa';
        case 'desktop':
        case 'windows':
            return '.zip';
        case 'macos':
            return '.zip,.tar.gz';
        case 'linux':
        case 'embedded':
        case 'other':
            return '.zip';
        default:
            return ''; // or handle unknown osType
    }
}

export type OsType = 'android' | 'ios' | 'desktop' | 'windows' | 'macos' | 'linux' | 'embedded' | 'other'

export async function isZipFile(file: File | Buffer): Promise<boolean> {
    const ZIP_SIGNATURE = [0x50, 0x4B, 0x03, 0x04]; // "PK\x03\x04"

    let header: Uint8Array;

    if (file instanceof File) {
        if (file.size < 4) return false;
        const buffer = await file.slice(0, 4).arrayBuffer();
        header = new Uint8Array(buffer);
    } else if (Buffer.isBuffer(file)) {
        if (file.length < 4) return false;
        header = new Uint8Array(file.slice(0, 4));
    } else {
        throw new TypeError("Unsupported file type");
    }

    return ZIP_SIGNATURE.every((byte, i) => header[i] === byte);
}

export async function isGzipFile(file: File | Buffer): Promise<boolean> {
    const GZIP_SIGNATURE = [0x1f, 0x8b];

    let header: Uint8Array;
    if (file instanceof File) {
        if (file.size < 2) return false;
        const buffer = await file.slice(0, 2).arrayBuffer();
        header = new Uint8Array(buffer);
    } else if (Buffer.isBuffer(file)) {
        if (file.length < 2) return false;
        header = new Uint8Array(file.slice(0, 2));
    } else {
        throw new TypeError("Unsupported file type");
    }

    return GZIP_SIGNATURE.every((byte, i) => header[i] === byte);
}

export const formatDate = (value?: string | null) => {
    return value ? formatRelativeTime(new Date(value)) : '-'
}

function formatRelativeTime(date: Date, baseDate = Date.now()) {
    const rtf = new Intl.RelativeTimeFormat(undefined, {
        numeric: 'auto',
        style: 'long',
    });
    const d1 = new Date(baseDate);
    const d2 = new Date(date);
    const diffInSeconds = Math.floor((d2.getTime() - d1.getTime()) / 1000);

    const units = [
        { unit: 'year', seconds: 60 * 60 * 24 * 365 },
        { unit: 'month', seconds: 60 * 60 * 24 * 30 },
        { unit: 'week', seconds: 60 * 60 * 24 * 7 },
        { unit: 'day', seconds: 60 * 60 * 24 },
        { unit: 'hour', seconds: 60 * 60 },
        { unit: 'minute', seconds: 60 },
        { unit: 'second', seconds: 1 },
    ];

    for (const { unit, seconds } of units) {
        const delta = diffInSeconds / seconds;
        if (Math.abs(delta) >= 1 || unit === 'second') {
            return rtf.format(Math.round(delta), unit as any);
        }
    }
}

export const isIosDevice = () => /(iPad|iPhone|iPod)/g.test(navigator.userAgent) || (/(Mac OS)/g.test(navigator.userAgent) && "ontouchend" in document)

export const generateManifestLink = (manifestData: any, orgName: string, appName: string, releaseId: string, publicLink: string | undefined, secureLink?: string) => {
    const data = {
        ...manifestData,
        orgName,
        appName,
        releaseId,
        publicLink,
        secureLink,
    }
    const dataStr = btoa(JSON.stringify(data))
    const dd = encodeURIComponent(`?data=${dataStr}`)
    return `itms-services://?action=download-manifest&url=${window.location.origin}/api/manifest.plist${dd}`
}

export const decodeJwt = (value: string) => {
    return jose.decodeJwt(value)
}

export type { MenuItem, MenuItemCommandEvent } from 'primevue/menuitem'
import type { MenuItemCommandEvent } from 'primevue/menuitem'

export const navigateFromTab = (event: MenuItemCommandEvent) => {
    navigateTo({
        name: event.item.routeName,
        params: event.item.routeParams,
    })
}

export function formatSimpleDate(value: string | undefined) {
    return value ? new Intl.DateTimeFormat(undefined, {
        dateStyle: 'long',
        timeStyle: 'medium',
    }).format(new Date(value)) : '-'
}

export function formatDateOnly(value: string | undefined) {
    return value ? new Intl.DateTimeFormat(undefined, {
        dateStyle: 'long',
    }).format(new Date(value)) : '-'
}

export function formatDateTime(value: string | undefined) {
    return value ? new Intl.DateTimeFormat(undefined, {
        dateStyle: 'long',
        timeStyle: 'short',
    }).format(new Date(value)) : '-'
}

export function safeRedirect(value?: string | null): string | undefined {
    if (!value) {
        return undefined
    }
    try {
        const decoded = decodeURIComponent(value)
        if (/^\/(?!\/|\\)/.test(decoded)) {
            return decoded
        }
    } catch (e) {
        console.error('Failed to decode redirect value', e)
    }
    return undefined
}
