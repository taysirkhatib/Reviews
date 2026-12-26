// THE GUESTS IN THE DRAWINGS: flat and without faces, seen from the side. Each one stands on 0, 0 and is about 212 high.

export const Shoe = ({ x, y, angle, color = "ink" }) => (
  <path
    transform={`translate(${x} ${y}) rotate(${angle})`}
    d="M-9-11C-9-13 0-13 2-11 4-7 12-6 16-3 18-1 17 2 15 2H-9C-11 2-11-1-9-11z"
    fill={`var(--${color})`}
  />
);

export const GuestInCoat = () => (
  <>
    <path d="M-10.8 -76.1Q-15.3 -41.5 -30.8 -14.3L-23.2 -9.7Q-3.7 -38.5 6.8 -71.9z" fill="var(--wood-1)" />
    <Shoe x={-29} y={-8} angle={24} />
    <path d="M-2.6 -71.2Q11.8 -38 18.6 -9.1L27.4 -10.9Q23.2 -42 14.6 -76.8z" fill="var(--night-light)" />
    <Shoe x={23} y={-3} angle={-6} />
    <path d="M-12-157C-22-131-27-98-31-58-14-51 14-51 31-58 28-96 22-131 15-156 9-164-6-164-12-157z" fill="var(--copper)" />
    <path d="M6-162C10-161 13-159 15-156 22-131 28-96 31-58 24-55 16-53 8-52 12-92 11-130 4-160z" fill="var(--brand-light)" />
    <path d="M-12-157C-22-131-27-98-31-58L-26-56C-22-96-16-128-7-160z" fill="var(--lamp-low)" opacity=".8" />
    <path d="M-24-112 25-112 26-103-26-103z" fill="var(--brand)" />
    <path d="M-1-150C-7-132-6-118 4-106L15-99" fill="none" stroke="var(--wood-6)" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="18" cy="-97" r="5.5" fill="var(--skin-light)" />
    <path d="M6-101h25l3 27H3z" fill="var(--wood-2)" />
    <path d="M12-101C12-113 25-113 25-101" fill="none" stroke="var(--wood-1)" strokeWidth="2.6" />
    <rect x="3.5" y="-93" width="30" height="3" fill="var(--wood-5)" />
    <path d="M-7-172H9V-152C4-147-3-147-6-152z" fill="var(--skin-light)" />
    <path d="M-10-160C-4-153 8-153 13-160L15-151C8-145-6-145-13-151z" fill="var(--peach-light)" />
    <path
      d="M-10-180C-10-194 0-199 8-197 16-195 18-188 18-184C18-181 20.5-179 20.5-177.5 20.5-175.5 17-176.5 17-174 17-168 13-164 7-164-3-164-10-170-10-180z"
      fill="var(--skin-light)"
    />
    <path d="M15-190C19-200 8-206-1-204-13-202-17-192-15-181-14-174-10-168-6-167-2-171-2-177 0-181 6-183 12-185 15-190z" fill="var(--wood-1)" />
    <circle cx="-13" cy="-203" r="8.5" fill="var(--wood-1)" />
    <circle cx="-15" cy="-205" r="3" fill="var(--wood-3)" opacity=".7" />
  </>
);

export const GuestWithRucksack = () => (
  <>
    <path d="M-13.8 -94Q-17.8 -49.4 -34.8 -16.7L-25.2 -11.3Q-3.2 -46.6 7.8 -90z" fill="var(--wood-5)" />
    <Shoe x={-32} y={-9} angle={26} color="wood-1" />
    <path d="M-5.5 -88.8Q11.4 -46.7 19.6 -10L30.4 -12Q25.6 -51.3 15.5 -95.2z" fill="var(--wood-6)" />
    <Shoe x={25} y={-3} angle={-6} color="wood-1" />
    <path d="M-19-158C-31-158-37-149-37-137V-112C-37-104-32-100-25-100H-14V-158z" fill="var(--copper)" />
    <path d="M-37-128H-22V-121H-37z" fill="var(--brand)" />
    <path d="M-16-161C-22-139-22-112-21-85-8-80 10-80 22-85 23-114 23-141 15-160 8-167-9-167-16-161z" fill="var(--night-light)" />
    <path d="M8-165C11-164 13-162 15-160 23-141 23-114 22-85 17-83 12-82 7-81.5 11-110 12-140 5-165z" fill="var(--ink)" />
    <path d="M-16-161C-22-139-22-112-21-85L-16-83C-17-112-16-138-9-164z" fill="var(--night-edge)" opacity=".85" />
    <path d="M-1-152C-6-134-3-120 6-110L19-112" fill="none" stroke="var(--wood-3)" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23" cy="-112" r="5.8" fill="var(--skin-tan)" />
    <path d="M-7-175H9V-157C4-152-3-152-6-157z" fill="var(--skin-tan)" />
    <path d="M-9-163C-3-157 8-157 12-163L13-157C7-151-5-151-11-157z" fill="var(--wood-8)" />
    <path
      d="M-10-183C-10-197 0-202 8-200 16-198 18-191 18-187C18-184 20.5-182 20.5-180.5 20.5-178.5 17-179.5 17-177 17-170 13-166 7-166-3-166-10-172-10-183z"
      fill="var(--skin-tan)"
    />
    <path d="M17-175C17-168 13-165 7-165 0-165-5-168-8-173L-6-186-3-186C-2-179 2-174 8-174 11-174 14-176 17-175z" fill="var(--wood-1)" />
    <path d="M18-193C20-202 10-208-1-207-13-206-16-194-13-180L-8-172C-6-176-6-182-2-186 6-186 14-188 18-193z" fill="var(--ink)" />
  </>
);

// The jacket and the head of the third guest, who also sits at the table in steps/Room.jsx
export const Jacket = () => (
  <>
    <path d="M-15-156C-21-138-21-122-20-103-8-98 9-98 21-103 22-122 21-140 15-155 8-162-8-162-15-156z" fill="var(--tint-strong)" />
    <path d="M7-161C11-160 13-157 15-155 21-140 22-122 21-103 17-101 12-100 7-99.5 11-120 11-142 4-161z" fill="var(--stone-line)" />
  </>
);

export const LongHair = () => (
  <>
    <path d="M-7-172H9V-154C4-149-3-149-6-154z" fill="var(--skin-fair)" />
    <path
      d="M-10-180C-10-194 0-199 8-197 16-195 18-188 18-184C18-181 20.5-179 20.5-177.5 20.5-175.5 17-176.5 17-174 17-168 13-164 7-164-3-164-10-170-10-180z"
      fill="var(--skin-fair)"
    />
    <path
      d="M16-191C19-201 8-207-2-205-16-202-20-190-20-176-20-160-24-148-28-138-18-132-6-138-4-152-2-164-3-176 1-182 7-184 13-186 16-191z"
      fill="var(--brand)"
    />
    <path
      d="M-12-200C-18-190-16-172-18-158-19-150-22-144-24-139"
      fill="none"
      stroke="var(--wood-6)"
      strokeWidth="2.4"
      strokeLinecap="round"
      opacity=".8"
    />
  </>
);

export const GuestWithCup = () => (
  <>
    <path d="M-6.6 -62.5Q-12.7 -37.8 -27.9 -13.9L-22.1 -10.1Q-4.3 -34.2 6.6 -57.5z" fill="var(--skin-fair)" />
    <Shoe x={-27} y={-8} angle={24} color="brand" />
    <path d="M-0.4 -57.1Q13.4 -33.9 18.6 -9.3L25.4 -10.7Q21.6 -38.1 12.4 -62.9z" fill="var(--skin-fair)" />
    <Shoe x={22} y={-3} angle={-6} color="brand" />
    <path d="M-14-112C-22-88-28-64-32-38-12-31 14-32 34-40 28-66 22-90 16-112z" fill="var(--wood-3)" />
    <path d="M6-112H16C22-90 28-66 34-40 26-37 19-35 11-34 14-62 11-90 6-112z" fill="var(--night-light)" />
    <path d="M-9-108C-14-84-18-60-20-36M1-108C1-84 0-60-3-33" fill="none" stroke="var(--wood-5)" strokeWidth="1.6" opacity=".7" />
    <Jacket />
    <path
      d="M-1-147C-6-131-3-119 7-112L20-119"
      fill="none"
      stroke="var(--peach-light)"
      strokeWidth="13"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="24" cy="-121" r="5.4" fill="var(--skin-fair)" />
    <path d="M20-139H35L32.5-117H22.5z" fill="var(--white)" stroke="var(--steel-light)" strokeWidth="1" />
    <path d="M20.7-132H34.3L33.4-124H21.6z" fill="var(--copper)" />
    <rect x="18.5" y="-142.5" width="18" height="4.5" rx="1.5" fill="var(--brand)" />
    <LongHair />
  </>
);
