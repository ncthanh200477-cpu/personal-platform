'use client';

import { useId } from 'react';

export type GCodeMachine = 'lathe' | 'mill';

type DiagramKind =
  | 'rapid-linear'
  | 'rapid'
  | 'linear'
  | 'arc-cw'
  | 'arc-ccw'
  | 'corner-radius'
  | 'chamfer'
  | 'absolute-relative'
  | 'compensation'
  | 'rough-finish'
  | 'thread-drill'
  | 'polar'
  | 'safe-plane'
  | 'drilling-cycle'
  | 'tapping'
  | 'subprogram'
  | 'tool-change'
  | 'units'
  | 'work-offset'
  | 'plane-select'
  | 'tool-length'
  | 'home-return'
  | 'generic';

interface GCodeTechnicalDiagramProps {
  machine: GCodeMachine;
  code: string;
  example?: string;
}

function classifyDiagram(machine: GCodeMachine, code: string): DiagramKind {
  const command = code.toUpperCase();
  if (/M98|M99/.test(command)) return 'subprogram';
  if (/T(?:XX|XXXX|\d{2,})|M6/.test(command)) return 'tool-change';
  if (machine === 'mill') {
    if (/G84|G74/.test(command)) return 'tapping';
    if (/G81|G82|G83/.test(command)) return 'drilling-cycle';
    if (/G98|G99/.test(command)) return 'safe-plane';
    if (/G16|G15/.test(command)) return 'polar';
    if (/G20|G21/.test(command)) return 'units';
    if (/G54|G55|G56|G57|G58|G59/.test(command)) return 'work-offset';
    if (/G17|G18|G19/.test(command)) return 'plane-select';
    if (/G43|G44|G49/.test(command)) return 'tool-length';
    if (/G28/.test(command)) return 'home-return';
  } else {
    if (/G78|G83/.test(command)) return 'thread-drill';
    if (/G73|G72/.test(command)) return 'rough-finish';
  }
  if (/G90|G91/.test(command)) return 'absolute-relative';
  if (/G41|G42|G40/.test(command)) return 'compensation';
  if (/G00/.test(command) && /G01/.test(command)) return 'rapid-linear';
  if (/G02/.test(command)) return 'arc-cw';
  if (/G03/.test(command)) return 'arc-ccw';
  if (/G01/.test(command) && /R(?:\.\.\.|[-\d])/.test(command)) return 'corner-radius';
  if (/G01/.test(command) && /C(?:\.\.\.|[-\d])/.test(command)) return 'chamfer';
  if (/G00/.test(command)) return 'rapid';
  if (/G01/.test(command)) return 'linear';
  return 'generic';
}

function diagramExample(
  machine: GCodeMachine,
  code: string,
  kind: DiagramKind,
  example?: string,
) {
  if (example) return `N1234 ${example} | mm`;
  if (kind === 'tool-change') return 'N1234 T01 M06 | dao 01';
  if (kind === 'units') return 'N1234 G21 · lập trình mm';
  if (kind === 'plane-select') return 'N1234 G17 · mặt phẳng XY';
  if (kind === 'tool-length') return 'N1234 G43 H01 Z50';
  if (kind === 'home-return') return 'N1234 G91 G28 Z0';
  if (kind === 'work-offset') return 'N1234 G54 G90 X... Y...';
  if (kind === 'subprogram') return 'N1234 M98 P0011 · M99';
  if (machine === 'lathe') return `N1234 ${code} X25 Z-30 | mm`;
  return `N1234 ${code} X25 Y30 | mm`;
}

export default function GCodeTechnicalDiagram({
  machine,
  code,
  example,
}: GCodeTechnicalDiagramProps) {
  const id = useId().replace(/:/g, '');
  const kind = classifyDiagram(machine, code);
  const lathe = machine === 'lathe';
  const rapidColor = '#dc2626';
  const cutColor = '#0284c7';
  const alternateCutColor = '#0f766e';
  const pathEnd = `url(#${id}-cut-arrow)`;
  const rapidEnd = `url(#${id}-rapid-arrow)`;

  return (
    <svg
      viewBox="0 0 640 340"
      role="img"
      aria-label={`${lathe ? 'Tiện' : 'Phay'} CNC: sơ đồ ${code}`}
      className="block h-auto w-full rounded-xl"
    >
      <title>{`Sơ đồ kỹ thuật ${code}`}</title>
      <desc>
        Hệ trục, gốc phôi W, mặt cắt phôi, dao cắt và hướng chuyển động theo mã lệnh.
      </desc>
      <defs>
        <pattern id={`${id}-stock`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="9" height="9" fill="#e2e8f0" />
          <path d="M0 0V9" stroke="#94a3b8" strokeWidth="2" />
        </pattern>
        <marker id={`${id}-cut-arrow`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0 0L8 4L0 8Z" fill={cutColor} />
        </marker>
        <marker id={`${id}-rapid-arrow`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0 0L8 4L0 8Z" fill={rapidColor} />
        </marker>
      </defs>
      <rect x="1" y="1" width="638" height="338" rx="14" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
      <path d="M15 279H625" stroke="#e2e8f0" strokeWidth="1" />
      <text x="22" y="27" fill="#475569" fontSize="12" fontWeight="700" letterSpacing="1.2">
        {lathe ? 'MẶT CẮT TIỆN X–Z' : 'MẶT BẰNG PHAY X–Y'}
      </text>

      {lathe ? (
        <>
          <path d="M155 132H512" stroke="#64748b" strokeWidth="1.5" strokeDasharray="7 6" />
          <path d="M215 96H500V168H215Z" fill={`url(#${id}-stock)`} stroke="#475569" strokeWidth="2" />
          <path d="M215 96V168M500 96V168" stroke="#334155" strokeWidth="2" />
          <path d="M165 78L204 114L180 130L148 111Z" fill="#64748b" stroke="#1e293b" strokeWidth="2" />
          <path d="M180 111L199 118L184 126L169 120Z" fill="#eab308" stroke="#854d0e" strokeWidth="2" />
          <path d="M155 132L199 132" stroke={cutColor} strokeWidth="2.5" markerEnd={pathEnd} />
          <path d="M500 132H582" stroke="#334155" strokeWidth="2" markerEnd={pathEnd} />
          <path d="M500 132V54" stroke="#334155" strokeWidth="2" markerEnd={pathEnd} />
          <path d="M500 132V213" stroke="#334155" strokeWidth="2" markerEnd={pathEnd} />
          <path d="M500 132H414" stroke="#334155" strokeWidth="2" markerEnd={pathEnd} />
          <circle cx="500" cy="132" r="5" fill="#dc2626" />
          <text x="509" y="126" fill="#dc2626" fontSize="15" fontWeight="700">W</text>
          <text x="585" y="137" fill="#0f172a" fontSize="13" fontWeight="700">+Z</text>
          <text x="392" y="137" fill="#0f172a" fontSize="13" fontWeight="700">−Z</text>
          <text x="492" y="48" fill="#0f172a" fontSize="13" fontWeight="700">+X</text>
          <text x="492" y="231" fill="#0f172a" fontSize="13" fontWeight="700">−X</text>
          <path d="M215 191V207M500 191V207M215 201H500" stroke="#64748b" strokeWidth="1.4" />
          <path d="M215 197L215 205M500 197L500 205" stroke="#64748b" strokeWidth="1.4" />
          <text x="346" y="220" fill="#475569" fontSize="12" textAnchor="middle">Z− · chiều dài gia công</text>
          <text x="229" y="89" fill="#475569" fontSize="11">Phôi</text>
          <text x="126" y="74" fill="#475569" fontSize="11">Dao tiện</text>
        </>
      ) : (
        <>
          <path d="M208 68H460V219H208Z" fill={`url(#${id}-stock)`} stroke="#475569" strokeWidth="2" />
          <path d="M208 68L226 52H478L460 68M460 68L478 52V203L460 219" fill="none" stroke="#64748b" strokeWidth="1.5" />
          <path d="M208 219H478V203" fill="none" stroke="#64748b" strokeWidth="1.5" />
          <path d="M208 219H130" stroke="#334155" strokeWidth="2" markerEnd={pathEnd} />
          <path d="M208 219H296" stroke="#334155" strokeWidth="2" markerEnd={pathEnd} />
          <path d="M208 219V134" stroke="#334155" strokeWidth="2" markerEnd={pathEnd} />
          <circle cx="208" cy="219" r="5" fill="#dc2626" />
          <text x="190" y="241" fill="#dc2626" fontSize="15" fontWeight="700">W</text>
          <text x="300" y="224" fill="#0f172a" fontSize="13" fontWeight="700">+X</text>
          <text x="111" y="224" fill="#0f172a" fontSize="13" fontWeight="700">−X</text>
          <text x="199" y="128" fill="#0f172a" fontSize="13" fontWeight="700">+Y</text>
          <path d="M334 39H374L386 56H322Z" fill="#335c81" stroke="#1e293b" strokeWidth="2" />
          <path d="M337 56L337 87M359 56V87M381 56L381 87" stroke="#d97706" strokeWidth="3" />
          <path d="M359 86V110" stroke={cutColor} strokeWidth="2.5" markerEnd={pathEnd} />
          <text x="408" y="88" fill="#475569" fontSize="11">Dao phay</text>
          <text x="347" y="249" fill="#475569" fontSize="11" textAnchor="middle">Phôi · G54</text>
        </>
      )}

      {kind === 'rapid-linear' && (
        <>
          <path d={lathe ? 'M150 76L265 76' : 'M180 191L282 131'} fill="none" stroke={rapidColor} strokeWidth="3" strokeDasharray="7 5" markerEnd={rapidEnd} />
          <path d={lathe ? 'M265 76L310 132' : 'M282 131L340 153'} fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <text x="261" y="65" fill={rapidColor} fontSize="11" fontWeight="700">G00 · nhanh</text>
          <text x="309" y="147" fill={cutColor} fontSize="11" fontWeight="700">G01 · chạy dao F</text>
        </>
      )}
      {kind === 'rapid' && (
        <>
          <path d={lathe ? 'M151 79L289 79' : 'M162 187L322 104'} fill="none" stroke={rapidColor} strokeWidth="3" strokeDasharray="7 5" markerEnd={rapidEnd} />
          <text x={lathe ? '256' : '245'} y={lathe ? '69' : '95'} fill={rapidColor} fontSize="12" fontWeight="700">G00 · không cắt</text>
        </>
      )}
      {kind === 'linear' && (
        <>
          <path d={lathe ? 'M156 79L293 132' : 'M161 186L335 111'} fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <text x="273" y="102" fill={cutColor} fontSize="12" fontWeight="700">G01 · F</text>
        </>
      )}
      {(kind === 'arc-cw' || kind === 'arc-ccw') && (
        <>
          <path d={lathe ? 'M154 128C180 51 292 53 323 128' : 'M180 190C192 99 300 82 356 144'} fill="none" stroke={kind === 'arc-cw' ? cutColor : alternateCutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d={lathe ? 'M154 128C185 205 292 206 323 128' : 'M180 190C193 249 301 250 356 144'} fill="none" stroke={kind === 'arc-cw' ? alternateCutColor : cutColor} strokeWidth="2" strokeDasharray="6 5" markerEnd={pathEnd} />
          <text x="261" y="50" fill={kind === 'arc-cw' ? cutColor : alternateCutColor} fontSize="12" fontWeight="700">G02 ↻</text>
          <text x="261" y="238" fill={kind === 'arc-ccw' ? cutColor : alternateCutColor} fontSize="12" fontWeight="700">G03 ↺ · R</text>
        </>
      )}
      {kind === 'corner-radius' && (
        <>
          <path d="M240 94V121Q240 145 264 145H309" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d="M235 89V121Q235 150 264 150H314" fill="none" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 4" />
          <path d="M239 157V175M306 157V175M239 169H306" stroke="#64748b" strokeWidth="1.3" />
          <text x="270" y="187" fill={cutColor} fontSize="12" fontWeight="700">R · bo cung</text>
        </>
      )}
      {kind === 'chamfer' && (
        <>
          <path d="M238 95V125L270 157H310" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d="M232 91V127L267 162H314" fill="none" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 4" />
          <path d="M248 130L264 114" stroke="#16a34a" strokeWidth="2" />
          <text x="269" y="180" fill={cutColor} fontSize="12" fontWeight="700">C · vát cạnh</text>
        </>
      )}
      {kind === 'absolute-relative' && (
        <>
          <path d={lathe ? 'M212 132L263 91L316 132L369 87' : 'M224 197L275 157L326 197L377 157'} fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d={lathe ? 'M212 132L263 173L316 132L369 174' : 'M224 197L275 232L326 197L377 232'} fill="none" stroke={alternateCutColor} strokeWidth="2" strokeDasharray="6 4" />
          {['P1', 'P2', 'P3', 'P4'].map((point, index) => (
            <text key={point} x={lathe ? 203 + index * 53 : 216 + index * 51} y={lathe ? 82 + (index % 2) * 55 : 147 + (index % 2) * 43} fill="#0f172a" fontSize="11" fontWeight="700">{point}</text>
          ))}
          <text x="400" y="93" fill={cutColor} fontSize="11" fontWeight="700">G90 · theo gốc W</text>
          <text x="400" y="111" fill={alternateCutColor} fontSize="11" fontWeight="700">G91 · theo bước Δ</text>
        </>
      )}
      {kind === 'compensation' && (
        <>
          <path d={lathe ? 'M210 78L310 78L365 135' : 'M234 187L312 120L389 187'} fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="5 4" />
          <path d={lathe ? 'M210 64L317 64L378 128' : 'M230 169L312 102L405 169'} fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d={lathe ? 'M210 91L303 91L352 142' : 'M239 205L312 138L373 205'} fill="none" stroke={alternateCutColor} strokeWidth="3" markerEnd={pathEnd} />
          <text x="401" y="119" fill={cutColor} fontSize="11" fontWeight="700">G41 · trái</text>
          <text x="401" y="139" fill={alternateCutColor} fontSize="11" fontWeight="700">G42 · phải</text>
          <text x="401" y="159" fill="#475569" fontSize="11">G40 · hủy bù</text>
        </>
      )}
      {kind === 'rough-finish' && (
        <>
          <path d={lathe ? 'M220 89H425M220 102H408M220 115H391M220 128H374M220 141H357' : 'M230 82H425M230 97H408M230 112H391M230 127H374M230 142H357'} fill="none" stroke={rapidColor} strokeWidth="2" strokeDasharray="6 4" markerEnd={rapidEnd} />
          <path d={lathe ? 'M220 150H350V124H390V103H430' : 'M230 163H337V143H376V121H421'} fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <text x="434" y="107" fill={rapidColor} fontSize="11" fontWeight="700">G73 · thô, nhiều lớp</text>
          <text x="434" y="140" fill={cutColor} fontSize="11" fontWeight="700">G72 · tinh</text>
          <text x="434" y="163" fill="#475569" fontSize="10">P–Q · U/W lượng dư</text>
        </>
      )}
      {kind === 'thread-drill' && (
        <>
          {lathe && /G78/.test(code.toUpperCase()) ? (
            <>
              <path d="M222 105L238 92L254 105L270 92L286 105L302 92L318 105L334 92L350 105L366 92L382 105L398 92L414 105" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
              <text x="286" y="184" fill={cutColor} fontSize="12" fontWeight="700">G78 · bước ren F</text>
            </>
          ) : lathe ? (
            <>
              <path d="M585 132H476" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
              <path d="M578 122L560 132L578 142" fill="none" stroke="#eab308" strokeWidth="4" />
              <text x="410" y="184" fill={cutColor} fontSize="12" fontWeight="700">G83 · khoan dọc trục</text>
            </>
          ) : (
            <>
              <path d="M359 69V193" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
              <path d="M344 116L359 144L374 116" fill="none" stroke="#eab308" strokeWidth="4" />
              <text x="382" y="149" fill={cutColor} fontSize="12" fontWeight="700">G83 · Q nhấp</text>
            </>
          )}
        </>
      )}
      {kind === 'polar' && (
        <>
          <path d="M208 219L346 128" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 4" />
          <path d="M208 219A165 165 0 0 1 373 219" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d="M208 219H372" stroke={alternateCutColor} strokeWidth="2" />
          <text x="268" y="175" fill={cutColor} fontSize="12" fontWeight="700">X = R</text>
          <text x="321" y="211" fill={alternateCutColor} fontSize="12" fontWeight="700">Y = góc θ</text>
          <text x="389" y="113" fill="#475569" fontSize="11">G16 · bật cực</text>
          <text x="389" y="132" fill="#475569" fontSize="11">G15 · hủy cực</text>
        </>
      )}
      {kind === 'safe-plane' && (
        <>
          <path d="M330 58H476" stroke={rapidColor} strokeWidth="2" strokeDasharray="6 4" />
          <path d="M330 88H476" stroke={cutColor} strokeWidth="2" strokeDasharray="6 4" />
          <path d="M364 40V157M412 40V187" stroke="#64748b" strokeWidth="2" markerEnd={pathEnd} />
          <path d="M349 58H476M349 88H476" stroke="#64748b" strokeWidth="1" />
          <text x="483" y="62" fill={rapidColor} fontSize="11" fontWeight="700">G98 · Z ban đầu</text>
          <text x="483" y="92" fill={cutColor} fontSize="11" fontWeight="700">G99 · mặt phẳng R</text>
        </>
      )}
      {kind === 'drilling-cycle' && (
        <>
          <path d="M278 60V166M327 60V166M376 60V166" stroke="#475569" strokeWidth="2" />
          <path d="M278 166V108" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d="M327 166V107M327 107V154M327 154V107" stroke={alternateCutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d="M376 166V105M376 105V140M376 140V117M376 117V158M376 158V104" stroke={cutColor} strokeWidth="2.5" strokeDasharray="5 3" markerEnd={pathEnd} />
          <text x="262" y="185" fill="#475569" fontSize="11" fontWeight="700">G81</text>
          <text x="310" y="185" fill="#475569" fontSize="11" fontWeight="700">G82 · P dwell</text>
          <text x="367" y="185" fill="#475569" fontSize="11" fontWeight="700">G83 · Q peck</text>
          <path d="M245 199H411" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 4" />
          <text x="421" y="203" fill="#475569" fontSize="10">R</text>
        </>
      )}
      {kind === 'tapping' && (
        <>
          <path d="M327 54V173" stroke="#475569" strokeWidth="6" />
          <path d="M318 85L336 95L318 105L336 115L318 125L336 135L318 145" fill="none" stroke="#eab308" strokeWidth="3" />
          <path d="M359 78V154" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d="M384 154V78" stroke={alternateCutColor} strokeWidth="3" markerEnd={pathEnd} />
          <text x="410" y="102" fill={cutColor} fontSize="11" fontWeight="700">G84 · taro phải</text>
          <text x="410" y="127" fill={alternateCutColor} fontSize="11" fontWeight="700">G74 · taro trái</text>
          <text x="410" y="152" fill="#475569" fontSize="10">Đồng bộ quay / lùi</text>
        </>
      )}
      {kind === 'subprogram' && (
        <>
          <rect x="238" y="70" width="120" height="48" rx="6" fill="#eff6ff" stroke="#2563eb" strokeWidth="2" />
          <rect x="392" y="148" width="120" height="48" rx="6" fill="#f0fdfa" stroke="#0f766e" strokeWidth="2" />
          <text x="298" y="91" fill="#1e3a8a" fontSize="12" fontWeight="700" textAnchor="middle">Chương trình chính</text>
          <text x="298" y="108" fill="#1e3a8a" fontSize="11" textAnchor="middle">M98 P...xxxx</text>
          <text x="452" y="169" fill="#115e59" fontSize="12" fontWeight="700" textAnchor="middle">Chương trình con</text>
          <text x="452" y="186" fill="#115e59" fontSize="11" textAnchor="middle">M99 · trở về</text>
          <path d="M358 94C421 91 431 119 451 145" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <path d="M394 171C335 182 317 146 307 120" fill="none" stroke={alternateCutColor} strokeWidth="2" strokeDasharray="5 4" markerEnd={pathEnd} />
        </>
      )}
      {kind === 'tool-change' && (
        <>
          <rect x={lathe ? 402 : 474} y="43" width="130" height="38" rx="6" fill="#eff6ff" stroke="#2563eb" strokeWidth="2" />
          <text x={lathe ? 467 : 539} y="59" fill="#1e3a8a" fontSize="11" fontWeight="700" textAnchor="middle">MAGAZINE / T-INDEX</text>
          <text x={lathe ? 467 : 539} y="73" fill="#1e3a8a" fontSize="10" textAnchor="middle">Txx → M6 → kiểm tra</text>
          <path d={lathe ? 'M450 82V94' : 'M539 82V96'} fill="none" stroke={cutColor} strokeWidth="2" markerEnd={pathEnd} />
        </>
      )}
      {kind === 'units' && (
        <>
          <rect x="484" y="90" width="112" height="90" rx="8" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
          <path d="M500 147H580M508 138V156M526 142V152M544 138V156M562 142V152M580 138V156" stroke={cutColor} strokeWidth="2" />
          <text x="540" y="112" fill="#0f172a" fontSize="12" fontWeight="700" textAnchor="middle">G20 · inch</text>
          <text x="540" y="130" fill="#0f172a" fontSize="12" fontWeight="700" textAnchor="middle">G21 · mm</text>
        </>
      )}
      {kind === 'work-offset' && (
        <>
          <circle cx="208" cy="219" r="13" fill="none" stroke="#dc2626" strokeWidth="2" />
          <path d="M208 219L272 169" fill="none" stroke={cutColor} strokeWidth="3" markerEnd={pathEnd} />
          <circle cx="272" cy="169" r="5" fill="#dc2626" />
          <text x="279" y="166" fill="#dc2626" fontSize="12" fontWeight="700">G54–G59</text>
          <text x="279" y="183" fill="#475569" fontSize="11">gốc phôi chọn</text>
        </>
      )}
      {kind === 'plane-select' && (
        <>
          <path d="M480 88L540 68L602 88L542 108Z" fill="#dbeafe" stroke={cutColor} strokeWidth="2" />
          <path d="M480 126L540 106L540 168L480 188Z" fill="#dcfce7" stroke="#16a34a" strokeWidth="2" />
          <path d="M556 112L602 96L602 158L556 174Z" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
          <text x="535" y="86" fill="#1e3a8a" fontSize="10" fontWeight="700" textAnchor="middle">G17 · XY</text>
          <text x="487" y="155" fill="#166534" fontSize="10" fontWeight="700">G18 · XZ</text>
          <text x="559" y="145" fill="#92400e" fontSize="10" fontWeight="700">G19 · YZ</text>
        </>
      )}
      {kind === 'tool-length' && (
        <>
          <path d="M483 71V177M474 71H492M474 177H492" stroke="#d97706" strokeWidth="2" />
          <text x="500" y="116" fill="#92400e" fontSize="12" fontWeight="700">Hxx</text>
          <text x="500" y="134" fill="#475569" fontSize="10">G43 / G44</text>
          <text x="500" y="149" fill="#475569" fontSize="10">G49 hủy bù</text>
        </>
      )}
      {kind === 'home-return' && (
        <>
          <path d={lathe ? 'M168 81H108V48' : 'M358 104V46H463'} fill="none" stroke={rapidColor} strokeWidth="3" strokeDasharray="6 4" markerEnd={rapidEnd} />
          <rect x={lathe ? 72 : 467} y="34" width="82" height="30" rx="6" fill="#fee2e2" stroke="#dc2626" />
          <text x={lathe ? 113 : 508} y="53" fill="#991b1b" fontSize="11" fontWeight="700" textAnchor="middle">G28 · HOME</text>
        </>
      )}
      {kind === 'generic' && (
        <>
          <rect x="478" y="100" width="128" height="62" rx="8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="542" y="122" fill="#334155" fontSize="11" fontWeight="700" textAnchor="middle">Chế độ modal</text>
          <text x="542" y="140" fill="#475569" fontSize="10" textAnchor="middle">xác nhận trước khi chạy</text>
        </>
      )}

      <rect x="15" y="295" width="610" height="31" rx="7" fill="#fef3c7" stroke="#16a34a" strokeWidth="2" />
      <text
        x="28"
        y="315"
        fill="#0f172a"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fontSize="13"
        fontWeight="700"
        textLength="580"
        lengthAdjust="spacingAndGlyphs"
      >
        {diagramExample(machine, code, kind, example)}
      </text>
    </svg>
  );
}
