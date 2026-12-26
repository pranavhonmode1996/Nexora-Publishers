import Image from 'next/image';

const assetPathPrefix = 'https://www.figma.com/api/mcp/asset/0eee0596-0f83-476c-bd2c-f5070533c5a4';
const img01 = `${assetPathPrefix}/2354bdada5b409da.png`;

export default function TestingFigma() {
  return (
    <div className="relative size-full" data-node-id="1:2" data-name="01">
      <div className="absolute bg-[#fafafa] h-[492px] left-0 top-0 w-[685px]" data-node-id="1:4" data-name="Background" />
      <div className="absolute h-[492px] left-0 top-0 w-[342.5px]" data-node-id="1:9" data-name="01">
        <Image
          alt=""
          className="absolute inset-0 max-w-none object-cover pointer-events-none size-full"
          src={img01}
          width={685}
          height={492}
        />
      </div>
      <div className="[word-break:break-word] absolute contents left-[375px] not-italic top-[145px]" data-node-id="223:49">
        <p className="absolute font-['Inter:Bold'] font-bold leading-[1.15] left-[375px] text-[38px] text-black top-[145px] tracking-[-1.9%] w-[276px]" data-node-id="1:6">
          Build your own team library
        </p>
        <p className="absolute font-['Inter:Regular'] font-normal leading-[24px] left-[375px] text-[#000000cc] text-[14px] top-[251px] tracking-[-0.6%] w-[278px]" data-node-id="1:7">
          Don’t reinvent the wheel with every design. Team libraries let you share styles and components across files, with everyone on your team.
        </p>
      </div>
    </div>
  );
}