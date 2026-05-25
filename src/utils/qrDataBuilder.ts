export type QrType =
  | 'url' | 'text' | 'email' | 'phone' | 'sms' | 'whatsapp'
  | 'vcard' | 'mecard' | 'wifi' | 'location' | 'event'
  | 'twitter' | 'instagram' | 'linkedin' | 'youtube' | 'facebook';

export function getDefaultFields(type: QrType): Record<string, string> {
  switch (type) {
    case 'url':       return { url: 'https://' };
    case 'text':      return { text: '' };
    case 'email':     return { email: '', subject: '', body: '' };
    case 'phone':     return { phone: '' };
    case 'sms':       return { phone: '', message: '' };
    case 'whatsapp':  return { phone: '', message: '' };
    case 'vcard':     return { firstName: '', lastName: '', phone: '', email: '', org: '', title: '', website: '', address: '' };
    case 'mecard':    return { firstName: '', lastName: '', phone: '', email: '', url: '', note: '' };
    case 'wifi':      return { ssid: '', password: '', encryption: 'WPA', hidden: 'false' };
    case 'location':  return { locMode: 'coords', lat: '', lng: '', mapsUrl: '' };
    case 'event':     return { title: '', start: '', end: '', location: '', description: '' };
    case 'twitter':   return { username: '' };
    case 'instagram': return { username: '' };
    case 'linkedin':  return { username: '' };
    case 'youtube':   return { url: '' };
    case 'facebook':  return { username: '' };
  }
}

export function buildQrData(type: QrType, fields: Record<string, string>): string {
  switch (type) {
    case 'url':
      return fields.url || 'https://optipress.app';

    case 'text':
      return fields.text || ' ';

    case 'email': {
      const params: string[] = [];
      if (fields.subject) params.push(`subject=${encodeURIComponent(fields.subject)}`);
      if (fields.body)    params.push(`body=${encodeURIComponent(fields.body)}`);
      return `mailto:${fields.email || ''}${params.length ? '?' + params.join('&') : ''}`;
    }

    case 'phone':
      return `tel:${fields.phone || ''}`;

    case 'sms':
      return `sms:${fields.phone || ''}${fields.message ? `?body=${encodeURIComponent(fields.message)}` : ''}`;

    case 'whatsapp': {
      const phone = (fields.phone || '').replace(/\D/g, '');
      const msg = fields.message ? `?text=${encodeURIComponent(fields.message)}` : '';
      return `https://wa.me/${phone}${msg}`;
    }

    case 'vcard': {
      const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
      const fn = [fields.firstName, fields.lastName].filter(Boolean).join(' ');
      if (fields.lastName || fields.firstName) lines.push(`N:${fields.lastName || ''};${fields.firstName || ''}`);
      if (fn) lines.push(`FN:${fn}`);
      if (fields.org)     lines.push(`ORG:${fields.org}`);
      if (fields.title)   lines.push(`TITLE:${fields.title}`);
      if (fields.phone)   lines.push(`TEL;TYPE=CELL:${fields.phone}`);
      if (fields.email)   lines.push(`EMAIL:${fields.email}`);
      if (fields.website) lines.push(`URL:${fields.website}`);
      if (fields.address) lines.push(`ADR:;;${fields.address};;;;`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }

    case 'mecard': {
      const parts: string[] = [];
      const name = [fields.lastName, fields.firstName].filter(Boolean).join(',');
      if (name)         parts.push(`N:${name}`);
      if (fields.phone) parts.push(`TEL:${fields.phone}`);
      if (fields.email) parts.push(`EMAIL:${fields.email}`);
      if (fields.url)   parts.push(`URL:${fields.url}`);
      if (fields.note)  parts.push(`NOTE:${fields.note}`);
      return `MECARD:${parts.join(';')};;`;
    }

    case 'wifi': {
      const enc  = fields.encryption || 'WPA';
      const hide = fields.hidden === 'true' ? 'true' : 'false';
      // Escape special chars in SSID/password per WiFi QR spec
      const ssid = (fields.ssid || '').replace(/([\\;,":])/g, '\\$1');
      const pwd  = (fields.password || '').replace(/([\\;,":])/g, '\\$1');
      return `WIFI:T:${enc};S:${ssid};P:${pwd};H:${hide};;`;
    }

    case 'location': {
      if (fields.locMode === 'maps') {
        return fields.mapsUrl || 'https://maps.google.com';
      }
      const lat = parseFloat(fields.lat || '0').toFixed(6);
      const lng = parseFloat(fields.lng || '0').toFixed(6);
      return `geo:${lat},${lng}`;
    }

    case 'event': {
      // datetime-local value "2024-01-15T10:30" → iCal "20240115T103000"
      const fmtDt = (s: string) => {
        const clean = s.replace(/[-:]/g, ''); // keeps T → "20240115T1030"
        return clean.length >= 13 ? clean.slice(0, 13) + '00' : clean;
      };
      const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
      ];
      if (fields.title)       lines.push(`SUMMARY:${fields.title}`);
      if (fields.start)       lines.push(`DTSTART:${fmtDt(fields.start)}`);
      if (fields.end)         lines.push(`DTEND:${fmtDt(fields.end)}`);
      if (fields.location)    lines.push(`LOCATION:${fields.location}`);
      if (fields.description) lines.push(`DESCRIPTION:${fields.description}`);
      lines.push('END:VEVENT', 'END:VCALENDAR');
      return lines.join('\r\n');
    }

    case 'twitter':
      return fields.username?.startsWith('http')
        ? fields.username
        : `https://x.com/${fields.username || ''}`;

    case 'instagram':
      return fields.username?.startsWith('http')
        ? fields.username
        : `https://www.instagram.com/${fields.username || ''}/`;

    case 'linkedin':
      return fields.username?.startsWith('http')
        ? fields.username
        : `https://www.linkedin.com/in/${fields.username || ''}/`;

    case 'youtube':
      return fields.url || `https://www.youtube.com/@${fields.username || ''}`;

    case 'facebook':
      return fields.url?.startsWith('http')
        ? fields.url
        : `https://www.facebook.com/${fields.username || ''}`;

    default:
      return 'https://optipress.app';
  }
}
