'use client';

import { useId } from 'react';

export type GCodeMachine = 'lathe' | 'mill';

type DiagramKind =
  | 'lathe-motion'
  | 'lathe-arc'
  | 'lathe-profile'
  | 'lathe-corner'
  | 'lathe-chamfer'
  | 'lathe-compensation'
  | 'lathe-roughing'
  | 'lathe-thread'
  | 'lathe-drilling'
  | 'mill-profile'
  | 'mill-drilling'
  | 'mill-safe-plane'
  | 'mill-tapping'
  | 'mill-polar'
  | 'mill-offset'
  | 'mill-plane'
  | 'mill-tool-length'
  | 'mill-home'
  | 'tool-change'
  | 'subprogram'
  | 'generic';

interface GCodeTechnicalDiagramProps {
  machine: GCodeMachine;
  code: string;
}

function classifyDiagram(machine: GCodeMachine, code: string): DiagramKind {
  const command = code.toUpperCase();
  if (/M98|M99/.test(command)) return 'subprogram';
  if (/T(?:XX|XXXX|\d{2,})|M0?6/.test(command)) return 'tool-change';

  if (machine === 'lathe') {
    if (/G78/.test(command)) return 'lathe-thread';
    if (/G83/.test(command)) return 'lathe-drilling';
    if (/G73|G72/.test(command)) return 'lathe-roughing';
    if (/G41|G42|G40/.test(command)) return 'lathe-compensation';
    if (/G02|G03/.test(command)) return 'lathe-arc';
    if (/G01/.test(command) && /R(?:\.\.\.|[-\d])/.test(command)) return 'lathe-corner';
    if (/G01/.test(command) && /C(?:\.\.\.|[-\d])/.test(command)) return 'lathe-chamfer';
    if (/G90|G91/.test(command)) return 'lathe-profile';
    if (/G00|G01/.test(command)) return 'lathe-motion';
  } else {
    if (/G84|G74/.test(command)) return 'mill-tapping';
    if (/G81|G82|G83/.test(command)) return 'mill-drilling';
    if (/G98|G99/.test(command)) return 'mill-safe-plane';
    if (/G41|G42|G40/.test(command)) return 'mill-profile';
    if (/G90|G91/.test(command)) return 'mill-profile';
    if (/G16|G15/.test(command)) return 'mill-polar';
    if (/G54|G55|G56|G57|G58|G59/.test(command)) return 'mill-offset';
    if (/G17|G18|G19/.test(command)) return 'mill-plane';
    if (/G43|G44|G49/.test(command)) return 'mill-tool-length';
    if (/G28/.test(command)) return 'mill-home';
  }

  return 'generic';
}

function LatheOrigin({ id }: { id: string }) {
  return (
    <>
      <path d="M55 120H486" fill="none" stroke="#64748b" strokeWidth="1.2" strokeDasharray="8 4 2 4" />
      <circle cx="430" cy="120" r="8" fill="#fff" stroke="#0f172a" strokeWidth="2" />
      <circle cx="430" cy="120" r="3" fill="#0f172a" />
      <text x="442" y="115" fill="#0f172a" fontSize="11" fontWeight="700">W</text>
      <path d="M430 120H486" stroke="#475569" strokeWidth="1.2" markerEnd={`url(#${id}-arrow-dim)`} />
      <text x="489" y="124" fill="#334155" fontSize="10" fontWeight="700">+Z</text>
    </>
  );
}

function LatheStock({ id, dimensions = false }: { id: string; dimensions?: boolean }) {
  return (
    <>
      <path
        d="M82 82H268V94H350V101H430V139H350V146H268V158H82Z"
        fill={`url(#${id}-steel)`}
        stroke="#475569"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M423 101H430V139H423Z" fill={`url(#${id}-hatch)`} stroke="#475569" strokeWidth="1" />
      <path d="M82 82H268V94H350V101H423M423 139H350V146H268V158H82" fill="none" stroke="#334155" strokeWidth="1" />
      <LatheOrigin id={id} />
      {dimensions && (
        <>
          <path d="M332 101V139" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
          <path d="M326 101H340M326 139H340" stroke="#475569" strokeWidth="1" />
          <text x="340" y="123" fill="#334155" fontSize="10" fontWeight="700" paintOrder="stroke" stroke="#f8fafc" strokeWidth="3">Ø25</text>
          <path d="M350 176H430" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
          <path d="M350 149V180M430 142V180" stroke="#64748b" strokeWidth="0.8" />
          <text x="390" y="171" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="700" paintOrder="stroke" stroke="#f8fafc" strokeWidth="3">30</text>
        </>
      )}
    </>
  );
}

function MillTopStock({ id }: { id: string }) {
  return (
    <>
      <path d="M150 42H386V194H150Z" fill={`url(#${id}-steel)`} stroke="#475569" strokeWidth="1.5" />
      <path d="M150 42H386V194H150Z" fill={`url(#${id}-hatch)`} opacity="0.32" />
      <path d="M150 42H386V194H150Z" fill="none" stroke="#334155" strokeWidth="1.2" />
      <circle cx="150" cy="194" r="7" fill="#fff" stroke="#0f172a" strokeWidth="2" />
      <circle cx="150" cy="194" r="2.5" fill="#0f172a" />
      <text x="136" y="214" fill="#0f172a" fontSize="10" fontWeight="700">W</text>
      <path d="M150 194H213" stroke="#475569" strokeWidth="1.2" markerEnd={`url(#${id}-arrow-dim)`} />
      <text x="217" y="198" fill="#334155" fontSize="10" fontWeight="700">+X</text>
      <path d="M150 194V137" stroke="#475569" strokeWidth="1.2" markerEnd={`url(#${id}-arrow-dim)`} />
      <text x="138" y="132" fill="#334155" fontSize="10" fontWeight="700">+Y</text>
    </>
  );
}

function MillSideStock({ id }: { id: string }) {
  return (
    <>
      <path d="M104 108H456V190H104Z" fill={`url(#${id}-steel)`} stroke="#475569" strokeWidth="1.5" />
      <path d="M104 108H456V190H104Z" fill={`url(#${id}-hatch)`} opacity="0.26" />
      <path d="M104 108H456V190H104Z" fill="none" stroke="#334155" strokeWidth="1.2" />
      <path d="M104 108H456" stroke="#0f172a" strokeWidth="2" />
      <text x="110" y="103" fill="#334155" fontSize="10" fontWeight="700">MẶT PHÔI</text>
    </>
  );
}

function ToolInsert({ x, y, id }: { x: number; y: number; id: string }) {
  return (
    <path
      d={`M${x} ${y - 10}L${x + 12} ${y}L${x} ${y + 10}L${x - 12} ${y}Z`}
      fill={`url(#${id}-tin)`}
      stroke="#854d0e"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  );
}

function DimensionText({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text
      x={x}
      y={y}
      fill="#334155"
      fontSize="10"
      fontWeight="700"
      paintOrder="stroke"
      stroke="#f8fafc"
      strokeWidth="3"
    >
      {children}
    </text>
  );
}

export default function GCodeTechnicalDiagram({ machine, code }: GCodeTechnicalDiagramProps) {
  const rawId = useId().replace(/:/g, '');
  const id = `cnc-${rawId}`;
  const kind = classifyDiagram(machine, code);

  let scene;
  if (kind === 'lathe-motion') {
    scene = (
      <>
        <LatheStock id={id} dimensions />
        <path d="M90 47H163L184 66L166 81H126Z" fill="#64748b" stroke="#334155" strokeWidth="1.5" />
        <ToolInsert x={179} y={79} id={id} />
        <text x="89" y="39" fill="#475569" fontSize="9" fontWeight="700">DAO TIỆN · INSERT 55°</text>
        {/G00/.test(code.toUpperCase()) && (
          <>
            <path d="M108 43H176V72" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="6 4" markerEnd={`url(#${id}-arrow-rapid)`} />
            <text x="112" y="57" fill="#dc2626" fontSize="9" fontWeight="700">G00 · RAPID</text>
          </>
        )}
        {/G01/.test(code.toUpperCase()) && (
          <>
            <path d="M183 79H349" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
            <text x="262" y="72" fill="#0369a1" fontSize="9" fontWeight="700">G01 · FEED</text>
          </>
        )}
      </>
    );
  } else if (kind === 'lathe-arc') {
    scene = (
      <>
        <LatheStock id={id} />
        <path d="M42 54H269V87H226V112H181" fill="none" stroke="#334155" strokeWidth="1.6" />
        <path d="M43 180H269V153H226V128H181" fill="none" stroke="#334155" strokeWidth="1.6" />
        <path d="M95 65H256A25 25 0 0 1 231 90V111" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M307 111V87A25 25 0 0 1 332 62H494" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M88 46H252" stroke="#cbd5e1" strokeWidth="1" />
        <text x="88" y="39" fill="#0f172a" fontSize="10" fontWeight="700">G02 ↻ · LÕM VAI</text>
        <text x="311" y="39" fill="#0f172a" fontSize="10" fontWeight="700">G03 ↺ · BO ĐẦU</text>
        <DimensionText x={184} y={101}>R15</DimensionText>
        <DimensionText x={374} y={101}>R15</DimensionText>
      </>
    );
  } else if (kind === 'lathe-profile') {
    scene = (
      <>
        <LatheStock id={id} />
        <path d="M98 68H254V95H307V114H354" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M97 176H252V149H305V130H354" fill="none" stroke="#0f766e" strokeWidth="2" strokeDasharray="5 3" markerEnd={`url(#${id}-arrow-feed)`} />
        {[
          { x: 111, y: 62, label: 'P1' },
          { x: 218, y: 62, label: 'P2' },
          { x: 281, y: 90, label: 'P3' },
          { x: 337, y: 108, label: 'P4' },
        ].map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="9" fill="#1e3a8a" stroke="#fff" strokeWidth="1.5" />
            <text x={point.x} y={point.y + 3} textAnchor="middle" fill="#fff" fontSize="7" fontWeight="700">{point.label}</text>
          </g>
        ))}
        <text x="449" y="79" fill="#1d4ed8" fontSize="9" fontWeight="700">G90 · từ W</text>
        <text x="449" y="95" fill="#0f766e" fontSize="9" fontWeight="700">G91 · cộng dồn</text>
        <DimensionText x={449} y={117}>G01 · X / Z</DimensionText>
      </>
    );
  } else if (kind === 'lathe-corner') {
    scene = (
      <>
        <LatheStock id={id} />
        <path d="M92 70H244V99H302V119H365" fill="none" stroke="#334155" strokeWidth="1.5" />
        <path d="M92 55H244V82A17 17 0 0 0 261 99H365" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <circle cx="261" cy="82" r="17" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
        <path d="M244 82H261M261 82V99" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <DimensionText x={270} y={78}>R · bo vai</DimensionText>
      </>
    );
  } else if (kind === 'lathe-chamfer') {
    scene = (
      <>
        <LatheStock id={id} />
        <path d="M92 70H244V99H302V119H365" fill="none" stroke="#334155" strokeWidth="1.5" />
        <path d="M92 55H244V82L261 99H365" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M244 82L261 99" stroke="#ca8a04" strokeWidth="3" />
        <path d="M237 89L247 79M258 102L268 92" stroke="#475569" strokeWidth="1" />
        <DimensionText x={270} y={91}>C · vát</DimensionText>
      </>
    );
  } else if (kind === 'lathe-compensation') {
    scene = (
      <>
        <LatheStock id={id} />
        <path d="M88 80H277V110H361" fill="none" stroke="#475569" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d="M88 65H277V95H361" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M88 95H277V125H361" fill="none" stroke="#0f766e" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <circle cx="277" cy="80" r="15" fill="none" stroke="#64748b" strokeWidth="1.2" />
        <circle cx="277" cy="65" r="3" fill="#1e3a8a" />
        <circle cx="277" cy="95" r="3" fill="#0f766e" />
        <path d="M277 65V80M277 80V95" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <text x="372" y="67" fill="#0369a1" fontSize="9" fontWeight="700">G41 · trái</text>
        <text x="372" y="100" fill="#0f766e" fontSize="9" fontWeight="700">G42 · phải</text>
        <DimensionText x={291} y={80}>R</DimensionText>
      </>
    );
  } else if (kind === 'lathe-roughing') {
    scene = (
      <>
        <LatheStock id={id} />
        {[70, 82, 94, 106].map((y, index) => (
          <path key={y} d={`M${92 + index * 6} ${y}H${370 - index * 12}`} fill="none" stroke="#0284c7" strokeWidth="1.8" markerEnd={`url(#${id}-arrow-feed)`} />
        ))}
        <path d="M100 121H267V108H350V101H425" fill="none" stroke="#0f766e" strokeWidth="2.5" />
        <path d="M366 68V104" fill="none" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <text x="375" y="86" fill="#334155" fontSize="9" fontWeight="700">U+ · dư tinh</text>
        <text x="102" y="57" fill="#0369a1" fontSize="9" fontWeight="700">G73 · NHIỀU LỚP THÔ</text>
        <text x="390" y="158" fill="#0f766e" fontSize="9" fontWeight="700">G72 · tinh</text>
        <DimensionText x={279} y={185}>R · lùi dao</DimensionText>
        <DimensionText x={364} y={185}>W+ · dư Z</DimensionText>
      </>
    );
  } else if (kind === 'lathe-thread') {
    scene = (
      <>
        <LatheStock id={id} />
        <path d="M87 82H428M87 158H428" stroke="#334155" strokeWidth="1.2" />
        <path d="M118 82L128 99L138 82L148 99L158 82L168 99L178 82L188 99L198 82L208 99L218 82L228 99L238 82L248 99L258 82L268 99L278 82L288 99L298 82L308 99L318 82L328 99L338 82L348 99L358 82L368 99L378 82L388 99L398 82L408 99" fill="none" stroke="#0284c7" strokeWidth="2" />
        <path d="M138 70H168" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <path d="M174 83V99" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <text x="145" y="64" fill="#334155" fontSize="9" fontWeight="700">P · bước</text>
        <text x="181" y="94" fill="#334155" fontSize="9" fontWeight="700">Q</text>
        <text x="258" y="185" fill="#0369a1" fontSize="10" fontWeight="700">G78 · REN 60°</text>
        <text x="389" y="70" fill="#475569" fontSize="9">lớp cắt</text>
      </>
    );
  } else if (kind === 'lathe-drilling') {
    scene = (
      <>
        <LatheStock id={id} />
        <path d="M508 120H325" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M516 112L500 120L516 128" fill="none" stroke="#ca8a04" strokeWidth="3" />
        <path d="M430 116H338M430 124H338" stroke="#475569" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="344" y="91" fill="#0369a1" fontSize="10" fontWeight="700">G83 · Q nhấp</text>
        <text x="357" y="151" fill="#475569" fontSize="9">Khoan dọc trục Z</text>
      </>
    );
  } else if (kind === 'mill-profile') {
    scene = (
      <>
        <MillTopStock id={id} />
        <path d="M221 75H333V162H221Z" fill="none" stroke="#334155" strokeWidth="1.5" />
        <path d="M203 58H350V179H203Z" fill="none" stroke="#0284c7" strokeWidth="2" strokeDasharray="6 3" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M203 58H333V75H350V162H333V179H203Z" fill="none" stroke="#0f766e" strokeWidth="1.5" />
        <circle cx="203" cy="58" r="17" fill="#fff" stroke="#1e3a8a" strokeWidth="2" />
        <path d="M195 45A15 15 0 0 1 216 50" fill="none" stroke="#0284c7" strokeWidth="1.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <circle cx="203" cy="58" r="2.5" fill="#1e3a8a" />
        <path d="M186 58H220" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <text x="224" y="58" fill="#1e3a8a" fontSize="9" fontWeight="700">R = Dxx/2</text>
        <text x="402" y="73" fill="#0369a1" fontSize="9" fontWeight="700">G90 · gốc W</text>
        <text x="402" y="90" fill="#0f766e" fontSize="9" fontWeight="700">G91 · từng đoạn</text>
        <text x="402" y="124" fill="#0369a1" fontSize="9" fontWeight="700">G41 · trái</text>
        <text x="402" y="141" fill="#0f766e" fontSize="9" fontWeight="700">G42 · phải</text>
        <text x="402" y="158" fill="#475569" fontSize="9">G40 · hủy bù</text>
        <text x="402" y="176" fill="#334155" fontSize="9">Dxx · bán kính dao</text>
      </>
    );
  } else if (kind === 'mill-drilling') {
    scene = (
      <>
        <MillSideStock id={id} />
        <path d="M81 46H477" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="5 4" />
        <path d="M81 75H477" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="2 3" />
        <text x="82" y="39" fill="#b91c1c" fontSize="9" fontWeight="700">MẶT PHẲNG BAN ĐẦU · G98</text>
        <text x="82" y="69" fill="#0369a1" fontSize="9" fontWeight="700">MẶT PHẲNG AN TOÀN R · G99</text>
        <path d="M176 61V148M285 61V164M394 61V148" stroke="#475569" strokeWidth="2" />
        <path d="M169 137L176 151L183 137M278 154L285 168L292 154M387 137L394 151L401 137" fill="none" stroke="#475569" strokeWidth="1.5" />
        <path d="M176 78V147" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M285 78V111M285 111V159M285 159V111" stroke="#0f766e" strokeWidth="2" strokeDasharray="4 2" />
        <path d="M394 78V108M394 108V91M394 91V125M394 125V105M394 105V149" stroke="#0284c7" strokeWidth="2.2" strokeDasharray="4 2" markerEnd={`url(#${id}-arrow-feed)`} />
        <circle cx="311" cy="144" r="12" fill="#fff" stroke="#475569" strokeWidth="1.5" />
        <path d="M311 144V136M311 144L317 147" stroke="#334155" strokeWidth="1.5" />
        <text x="303" y="174" fill="#334155" fontSize="8" fontWeight="700">P · DWELL</text>
        <text x="389" y="174" fill="#334155" fontSize="8" fontWeight="700">Q · PECK</text>
        <text x="165" y="174" fill="#334155" fontSize="8" fontWeight="700">G81</text>
      </>
    );
  } else if (kind === 'mill-safe-plane') {
    scene = (
      <>
        <MillSideStock id={id} />
        <path d="M80 48H484" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="5 4" />
        <path d="M80 76H484" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="2 3" />
        <path d="M278 48V144" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M350 108V48M365 108V76" stroke="#475569" strokeWidth="1.7" markerEnd={`url(#${id}-arrow-rapid)`} />
        <text x="82" y="40" fill="#b91c1c" fontSize="9" fontWeight="700">G98 · hồi về cao độ ban đầu</text>
        <text x="82" y="70" fill="#0369a1" fontSize="9" fontWeight="700">G99 · hồi về mặt phẳng R</text>
        <text x="294" y="135" fill="#334155" fontSize="9">Z đáy</text>
      </>
    );
  } else if (kind === 'mill-tapping') {
    scene = (
      <>
        <MillSideStock id={id} />
        <path d="M280 40V157" stroke="#475569" strokeWidth="5" />
        <path d="M270 96L290 104L270 112L290 120L270 128L290 136L270 144" fill="none" stroke={`url(#${id}-tin)`} strokeWidth="2.5" />
        <path d="M244 57A39 25 0 0 1 314 57" fill="none" stroke="#0284c7" strokeWidth="2" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M314 74A39 25 0 0 1 244 74" fill="none" stroke="#0f766e" strokeWidth="2" markerEnd={`url(#${id}-arrow-feed)`} />
        <text x="326" y="54" fill="#0369a1" fontSize="9" fontWeight="700">M03 → M04</text>
        <text x="326" y="72" fill="#0f766e" fontSize="9" fontWeight="700">G84 · đảo chiều</text>
        <text x="326" y="89" fill="#475569" fontSize="9">trục chính đồng bộ</text>
      </>
    );
  } else if (kind === 'mill-polar') {
    scene = (
      <>
        <MillTopStock id={id} />
        <circle cx="270" cy="120" r="62" fill="none" stroke="#cbd5e1" strokeWidth="1" />
        <path d="M270 120L329 79" stroke="#475569" strokeWidth="1.2" strokeDasharray="4 3" />
        <path d="M270 120A62 62 0 0 1 329 79" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <circle cx="270" cy="120" r="4" fill="#0f172a" />
        <text x="295" y="112" fill="#0369a1" fontSize="9" fontWeight="700">X = R</text>
        <text x="315" y="98" fill="#0f766e" fontSize="9" fontWeight="700">Y = θ</text>
        <text x="402" y="90" fill="#0369a1" fontSize="9" fontWeight="700">G16 · cực</text>
        <text x="402" y="108" fill="#475569" fontSize="9">G15 · hủy cực</text>
      </>
    );
  } else if (kind === 'mill-offset') {
    scene = (
      <>
        <MillTopStock id={id} />
        <path d="M208 65H346V167H208Z" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeDasharray="6 3" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M227 84H327V148H227Z" fill="none" stroke="#475569" strokeWidth="1.5" />
        <circle cx="208" cy="65" r="17" fill="#fff" stroke="#1e3a8a" strokeWidth="2" />
        <ToolInsert x={208} y={65} id={id} />
        <path d="M191 65H225" stroke="#475569" strokeWidth="1" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <text x="232" y="62" fill="#1e3a8a" fontSize="9" fontWeight="700">Dxx / 2</text>
        <text x="402" y="87" fill="#0369a1" fontSize="9" fontWeight="700">G54–G59</text>
        <text x="402" y="105" fill="#475569" fontSize="9">gốc phôi W</text>
      </>
    );
  } else if (kind === 'mill-plane') {
    scene = (
      <>
        <MillTopStock id={id} />
        <path d="M411 57L474 42L520 58L457 75Z" fill="#dbeafe" stroke="#0284c7" strokeWidth="1.5" />
        <path d="M411 91L457 75V137L411 153Z" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" />
        <path d="M468 94L520 78V140L468 156Z" fill="#fef3c7" stroke="#ca8a04" strokeWidth="1.5" />
        <text x="429" y="57" fill="#1e3a8a" fontSize="8" fontWeight="700">G17 · XY</text>
        <text x="413" y="116" fill="#166534" fontSize="8" fontWeight="700">G18 · XZ</text>
        <text x="471" y="120" fill="#92400e" fontSize="8" fontWeight="700">G19 · YZ</text>
      </>
    );
  } else if (kind === 'mill-tool-length') {
    scene = (
      <>
        <MillTopStock id={id} />
        <path d="M267 42V108M258 42H276M258 108H276" stroke="#ca8a04" strokeWidth="1.5" markerStart={`url(#${id}-arrow-dim)`} markerEnd={`url(#${id}-arrow-dim)`} />
        <path d="M267 40V120" stroke="#475569" strokeWidth="4" />
        <text x="284" y="67" fill="#92400e" fontSize="9" fontWeight="700">Hxx</text>
        <text x="284" y="84" fill="#475569" fontSize="9">G43 / G44</text>
        <text x="284" y="100" fill="#475569" fontSize="9">G49 · hủy bù</text>
      </>
    );
  } else if (kind === 'mill-home') {
    scene = (
      <>
        <MillTopStock id={id} />
        <path d="M271 111V45H465" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="5 4" markerEnd={`url(#${id}-arrow-rapid)`} />
        <rect x="427" y="63" width="97" height="29" rx="5" fill="#fff" stroke="#cbd5e1" />
        <text x="475" y="81" textAnchor="middle" fill="#334155" fontSize="9" fontWeight="700">G91 G28 · HOME</text>
      </>
    );
  } else if (kind === 'tool-change') {
    scene = machine === 'lathe' ? (
      <>
        <LatheStock id={id} />
        <path d="M74 54H184V77" fill="none" stroke="#0284c7" strokeWidth="2" markerEnd={`url(#${id}-arrow-feed)`} />
        <rect x="216" y="52" width="124" height="42" rx="5" fill="#fff" stroke="#94a3b8" />
        <text x="278" y="69" textAnchor="middle" fill="#334155" fontSize="9" fontWeight="700">T0202</text>
        <text x="278" y="84" textAnchor="middle" fill="#475569" fontSize="8">dao · offset hình học</text>
      </>
    ) : (
      <>
        <MillTopStock id={id} />
        <rect x="410" y="65" width="116" height="47" rx="5" fill="#fff" stroke="#94a3b8" />
        <text x="468" y="84" textAnchor="middle" fill="#334155" fontSize="9" fontWeight="700">T01 → M06</text>
        <text x="468" y="99" textAnchor="middle" fill="#475569" fontSize="8">đổi dao</text>
        <path d="M408 89H388" stroke="#0284c7" strokeWidth="2" markerEnd={`url(#${id}-arrow-feed)`} />
      </>
    );
  } else if (kind === 'subprogram') {
    scene = (
      <>
        <rect x="88" y="62" width="150" height="72" rx="7" fill="#fff" stroke="#64748b" strokeWidth="1.3" />
        <rect x="320" y="104" width="150" height="72" rx="7" fill="#fff" stroke="#64748b" strokeWidth="1.3" />
        <text x="163" y="86" textAnchor="middle" fill="#1e3a8a" fontSize="10" fontWeight="700">MAIN · M98 P...</text>
        <text x="163" y="104" textAnchor="middle" fill="#475569" fontSize="9">gọi chương trình con</text>
        <text x="395" y="128" textAnchor="middle" fill="#0f766e" fontSize="10" fontWeight="700">SUB · M99</text>
        <text x="395" y="146" textAnchor="middle" fill="#475569" fontSize="9">kết thúc / trở về</text>
        <path d="M238 88C281 65 321 75 342 103" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <path d="M319 153C274 178 234 164 215 136" fill="none" stroke="#0f766e" strokeWidth="2" strokeDasharray="5 3" markerEnd={`url(#${id}-arrow-feed)`} />
      </>
    );
  } else {
    scene = machine === 'lathe' ? (
      <>
        <LatheStock id={id} dimensions />
        <path d="M100 55H185L202 76" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <rect x="269" y="42" width="134" height="34" rx="5" fill="#fff" stroke="#cbd5e1" />
        <text x="336" y="63" textAnchor="middle" fill="#334155" fontSize="9" fontWeight="700">G-code · kiểm tra trục X/Z</text>
      </>
    ) : (
      <>
        <MillTopStock id={id} />
        <path d="M209 68H331V163H209Z" fill="none" stroke="#0284c7" strokeWidth="2.5" markerEnd={`url(#${id}-arrow-feed)`} />
        <rect x="402" y="69" width="124" height="43" rx="5" fill="#fff" stroke="#cbd5e1" />
        <text x="464" y="87" textAnchor="middle" fill="#334155" fontSize="9" fontWeight="700">G-code · X/Y/Z</text>
        <text x="464" y="101" textAnchor="middle" fill="#475569" fontSize="8">đường chạy dao</text>
      </>
    );
  }

  return (
    <svg
      viewBox="0 0 560 240"
      role="img"
      aria-label={`Sơ đồ kỹ thuật ${machine === 'lathe' ? 'tiện' : 'phay'} CNC cho ${code}`}
      className="block h-auto w-full rounded-xl"
    >
      <title>{`Sơ đồ kỹ thuật ${code}`}</title>
      <desc>Hình chiếu kỹ thuật có gốc phôi, vật liệu, dao và hướng chạy theo nhóm lệnh.</desc>
      <defs>
        <pattern id={`${id}-grid`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="#e2e8f0" strokeWidth="0.7" />
        </pattern>
        <pattern id={`${id}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#e2e8f0" />
          <path d="M0 0V8" stroke="#94a3b8" strokeWidth="1.4" />
        </pattern>
        <linearGradient id={`${id}-steel`} x1="0" x2="0.9" y1="0" y2="1">
          <stop offset="0" stopColor="#e2e8f0" />
          <stop offset="1" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={`${id}-tin`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#facc15" />
          <stop offset="1" stopColor="#ca8a04" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x="1" y="1" width="558" height="238" rx="12" />
        </clipPath>
        <marker id={`${id}-arrow-rapid`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0 0L7 3.5L0 7Z" fill="#ef4444" />
        </marker>
        <marker id={`${id}-arrow-feed`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0 0L7 3.5L0 7Z" fill="#0284c7" />
        </marker>
        <marker id={`${id}-arrow-dim`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse">
          <path d="M0 0L6 3L0 6Z" fill="#475569" />
        </marker>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect width="560" height="240" fill="#f8fafc" />
        <rect width="560" height="240" fill={`url(#${id}-grid)`} />
        <rect x="13" y="10" width={machine === 'lathe' ? 104 : 96} height="18" rx="9" fill="#fff" stroke="#cbd5e1" />
        <text x="21" y="22" fill="#475569" fontSize="8" fontWeight="700" letterSpacing="0.8">
          {machine === 'lathe' ? 'TURNING · X / Z' : 'MILLING · X / Y'}
        </text>
        {scene}
      </g>
      <rect x="0.5" y="0.5" width="559" height="239" rx="12" fill="none" stroke="#cbd5e1" strokeWidth="1" />
    </svg>
  );
}
