from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class PackageOut(BaseModel):
    id: str
    slug: str
    title: str
    place: str
    region: str
    category: str
    duration: str
    days: int
    price: int
    rating: str
    reviews: int
    group: str
    image: str
    galleryImage: Optional[str] = None
    accent: str
    featured: bool
    tag: Optional[str] = None
    dates: list[str]
    description: str
    highlights: list[str]
    itinerary: list[list[str]]


class PackageCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    place: str = Field(min_length=2, max_length=150)
    region: str = Field(min_length=2, max_length=80)
    category: Literal["Domestic", "International"] = "Domestic"
    duration: str = Field(min_length=2, max_length=80)
    days: int = Field(ge=1, le=60)
    price: int = Field(ge=500)
    group: str = Field(default="6–12", min_length=1, max_length=40)
    image: str = Field(
        default="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1100&q=85"
    )
    galleryImage: Optional[str] = None
    accent: str = Field(default="valley")
    featured: bool = False
    tag: Optional[str] = None
    dates: list[str] = Field(min_length=1)
    description: str = Field(min_length=5, max_length=2000)
    highlights: list[str] = Field(default_factory=list)
    itinerary: list[list[str]] = Field(default_factory=list)


class PackageUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    place: Optional[str] = Field(default=None, min_length=2, max_length=150)
    region: Optional[str] = Field(default=None, min_length=2, max_length=80)
    category: Optional[Literal["Domestic", "International"]] = None
    duration: Optional[str] = Field(default=None, min_length=2, max_length=80)
    days: Optional[int] = Field(default=None, ge=1, le=60)
    price: Optional[int] = Field(default=None, ge=500)
    group: Optional[str] = Field(default=None, min_length=1, max_length=40)
    image: Optional[str] = None
    galleryImage: Optional[str] = None
    featured: Optional[bool] = None
    tag: Optional[str] = None
    dates: Optional[list[str]] = None
    description: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    highlights: Optional[list[str]] = None


class ImageUploadIn(BaseModel):
    filename: str = Field(min_length=1, max_length=255)
    data: str = Field(min_length=10)


class ImageUploadOut(BaseModel):
    url: str


class DestinationOut(BaseModel):
    name: str
    count: str
    image: str
    filter: str


class BookingCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    mobile: str = Field(min_length=10, max_length=20)
    notes: str = Field(default="", max_length=500)
    packageId: str = Field(min_length=1)
    date: str = Field(min_length=1)
    adults: int = Field(ge=1, le=12)
    children: int = Field(ge=0, le=12)


class BookingStatusUpdate(BaseModel):
    status: Literal["PENDING", "CONFIRMED", "REJECTED"]


class BookingOut(BaseModel):
    ref: str
    name: str
    mobile: str
    email: str
    notes: str
    packageId: str
    packageTitle: str
    date: str
    adults: int
    children: int
    status: Literal["PENDING", "CONFIRMED", "REJECTED", "NEW", "CONTACTED", "ON_TRIP", "COMPLETED", "CANCELLED"]
    pickupOtp: Optional[str] = None
    assignedAgentName: Optional[str] = None
    assignedVehicleName: Optional[str] = None
    assignedVehicleNumber: Optional[str] = None
    createdAt: str


class ContactCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    message: str = Field(min_length=1, max_length=2000)


class NewsletterCreate(BaseModel):
    email: EmailStr


class MessageResponse(BaseModel):
    ok: bool = True
    message: str


class TransferCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    mobile: str = Field(min_length=10, max_length=20)
    fromPlace: str = Field(min_length=2, max_length=150)
    toPlace: str = Field(min_length=2, max_length=150)
    tripType: Literal["One Way", "Two Way"] = "One Way"
    travelDate: str = Field(min_length=1, max_length=40)
    returnDate: Optional[str] = Field(default=None, max_length=40)
    passengers: int = Field(ge=1, le=30)
    vehicleType: str = Field(default="SUV / Innova", max_length=60)
    notes: str = Field(default="", max_length=500)


class TransferStatusUpdate(BaseModel):
    status: Literal["NEW", "CONTACTED", "CONFIRMED", "ON_TRIP", "COMPLETED", "CANCELLED"]


class TransferAssignUpdate(BaseModel):
    agentId: Optional[int] = None


class TransferOtpVerify(BaseModel):
    otp: str = Field(min_length=4, max_length=6)


class TransferRatingIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    feedback: str = Field(default="", max_length=500)


class TransferPublicOut(BaseModel):
    ref: str
    fromPlace: str
    toPlace: str
    vehicleType: str
    assignedAgentName: Optional[str] = None
    status: str
    rating: Optional[int] = None
    feedback: Optional[str] = None


class TransferOut(BaseModel):
    ref: str
    name: str
    mobile: str
    email: str
    fromPlace: str
    toPlace: str
    tripType: Literal["One Way", "Two Way"] = "One Way"
    travelDate: str
    returnDate: Optional[str] = None
    passengers: int
    vehicleType: str
    notes: str
    status: Literal["NEW", "CONTACTED", "CONFIRMED", "ON_TRIP", "COMPLETED", "CANCELLED"]
    assignedAgentId: Optional[int] = None
    assignedAgentName: Optional[str] = None
    assignedVehicleName: Optional[str] = None
    assignedVehicleNumber: Optional[str] = None
    pickupOtp: Optional[str] = None
    rating: Optional[int] = None
    feedback: Optional[str] = None
    ratedAt: Optional[str] = None
    createdAt: str



class OfferCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    badge: str = Field(min_length=1, max_length=40)
    code: str = Field(default="", max_length=30)
    description: str = Field(default="", max_length=240)
    targetPath: Literal["/packages", "/transfer"] = "/packages"
    active: bool = True


class OfferUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=120)
    badge: Optional[str] = Field(default=None, min_length=1, max_length=40)
    code: Optional[str] = Field(default=None, max_length=30)
    description: Optional[str] = Field(default=None, max_length=240)
    targetPath: Optional[Literal["/packages", "/transfer"]] = None
    active: Optional[bool] = None


class OfferOut(BaseModel):
    id: int
    title: str
    badge: str
    code: str
    description: str
    targetPath: str
    active: bool
    createdAt: str


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=128)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    role: str = "super_admin"
    name: str = "Super Admin"
    id: Optional[int] = None


class AdminUserOut(BaseModel):
    username: str
    role: str = "super_admin"
    name: str = "Super Admin"
    id: Optional[int] = None


class AgentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    vehicleName: str = Field(min_length=2, max_length=120)
    vehicleNumber: str = Field(min_length=2, max_length=40)
    rcDocUrl: str = Field(min_length=5, max_length=500)
    dlDocUrl: str = Field(min_length=5, max_length=500)
    fitnessDocUrl: Optional[str] = Field(default=None, max_length=500)
    permitDocUrl: str = Field(min_length=5, max_length=500)
    permitDetails: str = Field(min_length=2, max_length=500)


class AgentUpdate(BaseModel):
    active: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=8, max_length=128)


class AgentOut(BaseModel):
    id: int
    name: str
    email: str
    active: bool
    vehicleName: Optional[str] = None
    vehicleNumber: Optional[str] = None
    rcDocUrl: Optional[str] = None
    dlDocUrl: Optional[str] = None
    fitnessDocUrl: Optional[str] = None
    permitDocUrl: Optional[str] = None
    permitDetails: Optional[str] = None
    createdAt: str
