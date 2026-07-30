from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


HEX_COLOR_PATTERN = r"^#[0-9a-fA-F]{6}$"


class PlayerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Naam mag niet leeg zijn")
        return value


class PlayerUpdate(PlayerCreate):
    pass


class Player(PlayerCreate):
    id: str
    createdAt: datetime

    model_config = ConfigDict(populate_by_name=True)


class Segment(BaseModel):
    id: str
    text: str = Field(min_length=1, max_length=160)
    weight: float = Field(ge=0.1, le=100)
    fontSize: int = Field(ge=12, le=48)
    textColor: str = Field(pattern=HEX_COLOR_PATTERN)
    backgroundColor: str = Field(pattern=HEX_COLOR_PATTERN)

    @field_validator("text")
    @classmethod
    def clean_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Segmenttekst mag niet leeg zijn")
        return value


class SegmentInput(BaseModel):
    id: str | None = None
    text: str = Field(min_length=1, max_length=160)
    weight: float = Field(default=1, ge=0.1, le=100)
    fontSize: int = Field(default=18, ge=12, le=48)
    textColor: str = Field(default="#FFFFFF", pattern=HEX_COLOR_PATTERN)
    backgroundColor: str = Field(default="#5B5BD6", pattern=HEX_COLOR_PATTERN)

    @field_validator("text")
    @classmethod
    def clean_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Segmenttekst mag niet leeg zijn")
        return value


class BoardCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    backgroundColor: str = Field(default="#16182A", pattern=HEX_COLOR_PATTERN)
    pointerColor: str = Field(default="#FFB84D", pattern=HEX_COLOR_PATTERN)
    segments: list[SegmentInput] = Field(min_length=2, max_length=24)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Boardnaam mag niet leeg zijn")
        return value


class BoardUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    backgroundColor: str | None = Field(default=None, pattern=HEX_COLOR_PATTERN)
    pointerColor: str | None = Field(default=None, pattern=HEX_COLOR_PATTERN)
    segments: list[SegmentInput] | None = Field(default=None, min_length=2, max_length=24)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Boardnaam mag niet leeg zijn")
        return value

    @model_validator(mode="after")
    def reject_explicit_nulls(self) -> "BoardUpdate":
        for field_name in ("name", "backgroundColor", "pointerColor", "segments"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} mag niet null zijn")
        return self


class Board(BaseModel):
    id: str
    name: str
    backgroundColor: str
    pointerColor: str
    segments: list[Segment]
    createdAt: datetime
    updatedAt: datetime


class SpinCreate(BaseModel):
    playerId: str
    boardId: str


class SpinUpdate(BaseModel):
    status: Literal["completed"]


class SegmentStyleSnapshot(BaseModel):
    fontSize: int
    textColor: str
    backgroundColor: str


class Spin(BaseModel):
    id: str
    playerId: str | None
    playerNameSnapshot: str
    boardId: str | None
    boardNameSnapshot: str
    segmentId: str | None
    segmentTextSnapshot: str
    segmentStyleSnapshot: SegmentStyleSnapshot
    status: Literal["open", "completed"]
    spunAt: datetime
    completedAt: datetime | None


class DataFile(BaseModel):
    schemaVersion: int = 1
    players: list[Player] = Field(default_factory=list)
    boards: list[Board] = Field(default_factory=list)
    spins: list[Spin] = Field(default_factory=list)
