"use client";
import { useState } from "react";
import { Bar, BarChart, XAxis } from "recharts";
import { AppBar } from "@/components/app-bar";
import { useT } from "@/i18n";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Kbd } from "@/components/ui/kbd";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { InfoIcon } from "@/components/icons";

const chart = { posts: { label: "Posts", color: "var(--color-chart-2)" } } satisfies ChartConfig;
const data = [{ d: "Mon", posts: 4 }, { d: "Tue", posts: 9 }, { d: "Wed", posts: 6 }, { d: "Thu", posts: 12 }, { d: "Fri", posts: 8 }];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-3"><h2 className="t-overline">{title}</h2><div className="space-y-3">{children}</div></section>;
}

/** Living reference of the official shadcn/ui (Base UI) components shipped in src/components/ui. */
export function ComponentsGallery() {
  const { t } = useT();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [progress] = useState(64);
  return (
    <TooltipProvider>
      <AppBar title="shadcn/ui" back parent={{ label: t("nav.settings"), href: "/settings" }} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-2xl space-y-8 p-4 pb-16">
          <Block title="Buttons"><div className="flex flex-wrap gap-2"><Button>Default</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button><Button variant="destructive">Delete</Button><Button disabled><Spinner /> Loading</Button></div>
            <ButtonGroup><Button variant="outline">Day</Button><Button variant="outline">Week</Button><Button variant="outline">Month</Button></ButtonGroup>
            <div className="flex flex-wrap items-center gap-2"><Badge>Badge</Badge><Badge variant="secondary">Secondary</Badge><Badge variant="outline">Outline</Badge><Kbd>⌘K</Kbd><Toggle aria-label="Bold" variant="outline">B</Toggle>
              <ToggleGroup defaultValue={["a"]}><ToggleGroupItem value="a">A</ToggleGroupItem><ToggleGroupItem value="b">B</ToggleGroupItem></ToggleGroup></div></Block>

          <Block title="Form">
            <Field><FieldLabel>Email</FieldLabel><Input placeholder="you@example.com" /><FieldDescription>We never share it.</FieldDescription></Field>
            <InputGroup><InputGroupAddon>@</InputGroupAddon><InputGroupInput placeholder="username" /></InputGroup>
            <Textarea placeholder="Message" />
            <NativeSelect><NativeSelectOption>Uzbekistan</NativeSelectOption><NativeSelectOption>Kazakhstan</NativeSelectOption></NativeSelect>
            <div className="flex items-center gap-4"><Checkbox defaultChecked /><Switch defaultChecked /><RadioGroup defaultValue="a" className="flex"><RadioGroupItem value="a" /><RadioGroupItem value="b" /></RadioGroup></div>
            <InputOTP maxLength={4}><InputOTPGroup><InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} /><InputOTPSlot index={3} /></InputOTPGroup></InputOTP>
          </Block>

          <Block title="Feedback">
            <Alert><InfoIcon /><AlertTitle>Heads up</AlertTitle><AlertDescription>Official Base UI alert.</AlertDescription></Alert>
            <Progress value={progress} /><div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><div className="space-y-2"><Skeleton className="h-3 w-40" /><Skeleton className="h-3 w-24" /></div></div>
            <Empty><EmptyHeader><EmptyTitle>Nothing here</EmptyTitle><EmptyDescription>Empty state component.</EmptyDescription></EmptyHeader></Empty>
          </Block>

          <Block title="Overlays"><div className="flex flex-wrap gap-2">
            <Dialog><DialogTrigger render={<Button variant="outline" />}>Dialog</DialogTrigger><DialogContent><DialogHeader><DialogTitle>Dialog</DialogTitle><DialogDescription>Base UI dialog.</DialogDescription></DialogHeader></DialogContent></Dialog>
            <Sheet><SheetTrigger render={<Button variant="outline" />}>Sheet</SheetTrigger><SheetContent><SheetHeader><SheetTitle>Sheet</SheetTitle><SheetDescription>Slides in from the side.</SheetDescription></SheetHeader></SheetContent></Sheet>
            <DropdownMenu><DropdownMenuTrigger render={<Button variant="outline" />}>Menu</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>Profile</DropdownMenuItem><DropdownMenuItem>Settings</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
            <Tooltip><TooltipTrigger render={<Button variant="outline" />}>Tooltip</TooltipTrigger><TooltipContent>Helpful hint</TooltipContent></Tooltip>
            <HoverCard><HoverCardTrigger render={<Button variant="link" />}>@devbot</HoverCardTrigger><HoverCardContent>Developer community bot</HoverCardContent></HoverCard></div></Block>

          <Block title="Navigation">
            <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink href="/settings">Settings</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>Components</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <Tabs defaultValue="a"><TabsList><TabsTrigger value="a">Account</TabsTrigger><TabsTrigger value="b">Password</TabsTrigger></TabsList><TabsContent value="a">Account tab</TabsContent><TabsContent value="b">Password tab</TabsContent></Tabs>
            <Pagination><PaginationContent><PaginationItem><PaginationPrevious href="#" /></PaginationItem><PaginationItem><PaginationLink href="#" isActive>1</PaginationLink></PaginationItem><PaginationItem><PaginationLink href="#">2</PaginationLink></PaginationItem><PaginationItem><PaginationNext href="#" /></PaginationItem></PaginationContent></Pagination>
            <Command className="rounded-lg border"><CommandInput placeholder="Search…" /><CommandList><CommandEmpty>No results</CommandEmpty><CommandGroup heading="Pages"><CommandItem>Home</CommandItem><CommandItem>Explore</CommandItem></CommandGroup></CommandList></Command>
          </Block>

          <Block title="Content">
            <Card><CardHeader><CardTitle>Card</CardTitle><CardDescription>Surface with header and content.</CardDescription></CardHeader><CardContent>Body</CardContent></Card>
            <Accordion><AccordionItem value="1"><AccordionTrigger>Accordion</AccordionTrigger><AccordionContent>Collapsible content.</AccordionContent></AccordionItem></Accordion>
            <Collapsible><CollapsibleTrigger render={<Button variant="ghost" />}>Collapsible</CollapsibleTrigger><CollapsibleContent>Hidden until opened.</CollapsibleContent></Collapsible>
            <Item variant="outline"><ItemMedia variant="icon"><InfoIcon /></ItemMedia><ItemContent><ItemTitle>Item</ItemTitle><ItemDescription>List row primitive.</ItemDescription></ItemContent></Item>
            <div className="flex items-center gap-3"><AvatarGroup><Avatar><AvatarFallback>UE</AvatarFallback></Avatar><Avatar><AvatarFallback>AB</AvatarFallback></Avatar></AvatarGroup><Separator orientation="vertical" className="h-6" /><span className="t-meta">Avatars</span></div>
            <AspectRatio ratio={16 / 6} className="overflow-hidden rounded-lg bg-muted"><div className="grid size-full place-items-center t-meta">16 : 6</div></AspectRatio>
            <ScrollArea className="h-24 rounded-lg border p-3">{Array.from({ length: 12 }, (_, i) => <p key={i} className="t-meta">Scrollable line {i + 1}</p>)}</ScrollArea>
          </Block>

          <Block title="Data">
            <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead></TableRow></TableHeader><TableBody><TableRow><TableCell>Madina</TableCell><TableCell>Mobile</TableCell></TableRow><TableRow><TableCell>Jasur</TableCell><TableCell>Fullstack</TableCell></TableRow></TableBody></Table>
            <ChartContainer config={chart} className="h-40 w-full"><BarChart data={data}><XAxis dataKey="d" tickLine={false} axisLine={false} /><ChartTooltip content={<ChartTooltipContent />} /><Bar dataKey="posts" fill="var(--color-posts)" radius={6} /></BarChart></ChartContainer>
            <Calendar mode="single" selected={date} onSelect={setDate} className="rounded-lg border" />
            <Carousel className="mx-10"><CarouselContent>{[1, 2, 3].map((n) => <CarouselItem key={n}><div className="grid h-24 place-items-center rounded-lg bg-muted">Slide {n}</div></CarouselItem>)}</CarouselContent><CarouselPrevious /><CarouselNext /></Carousel>
          </Block>
        </div>
      </div>
    </TooltipProvider>
  );
}
