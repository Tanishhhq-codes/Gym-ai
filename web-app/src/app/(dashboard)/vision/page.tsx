import VisionCamera from "@/components/vision/VisionCamera";

export default function VisionPage() {
  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full max-w-5xl">
        <VisionCamera />
      </div>
    </div>
  );
}
