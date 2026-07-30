export type SpinStatus = "open" | "completed";

export type Player = {
  id: string;
  name: string;
  createdAt: string;
};

export type Segment = {
  id: string;
  text: string;
  weight: number;
  fontSize: number;
  textColor: string;
  backgroundColor: string;
};

export type SegmentInput = Omit<Segment, "id"> & { id?: string };

export type Board = {
  id: string;
  name: string;
  backgroundColor: string;
  pointerColor: string;
  segments: Segment[];
  createdAt: string;
  updatedAt: string;
};

export type BoardInput = {
  name: string;
  backgroundColor: string;
  pointerColor: string;
  segments: SegmentInput[];
};

export type Spin = {
  id: string;
  playerId: string | null;
  playerNameSnapshot: string;
  boardId: string | null;
  boardNameSnapshot: string;
  segmentId: string | null;
  segmentTextSnapshot: string;
  segmentStyleSnapshot: {
    fontSize: number;
    textColor: string;
    backgroundColor: string;
  };
  status: SpinStatus;
  spunAt: string;
  completedAt: string | null;
};
