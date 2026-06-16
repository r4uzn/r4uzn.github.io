![image1](/assets/img/kernel1/image1.png)

vmware에 리눅스 설치해서 앞으로 필요할 거 같은 패키지들을 한번에 설치 진행해주었다.

![image2](/assets/img/kernel1/image2.png)

linux-source 를 설치하면 커널 소스 압축 파일을 /usr/src 경로에 넣어준다.

커널 소스는 커널을 이루는 C 코드이다.

리눅스는 사용자 프로그램(ls, bash, python), 라이브러리(libc), 리눅스 커널(syscall 처리, 파일 시스템, 프로세스 관리, 메모리 관리, 네트워크, 드라이버) 등으로 나뉘어져 있는데, 커널은 운영체제의 중요한 부분이고 그 커널도 코드로 이루어져 있기 때문에 우리가 방금 해당 코드들의 압축파일을 받은 것이다.

우리가 ls 명령을 입력하면 ls 프로그램은 직접 디스크를 읽지 않고 커널에게 요청을 한다.

이때 커널 안에서 실제로 실행되는 코드가 커널 소스 안에 있기 때문에 커널 내부의 동작과 분석을 하려면 해당 코드들을 분석해야 한다!

fs/open.c는 파일 열기 관련 커널 코드가 있고,
kernel/fork.c는 프로세스 생성 관련 코드,

kernel/cred.c 와 include/linux/cred.h는 권한 정보인 cred 관련 코드가 있다.

이제 내가 유저 프로그램에서 open(), read(), write() 같은 걸 호출하면 커널 안에서는 어떤 코드로 들어가는지 확인해보겠다!

![image3](/assets/img/kernel1/image3.png)

먼저 압축해제

CPU는 공간을 User mode와 Kernel mode 두 개로 나눠서 실행하는데, 앞서 말했듯이 user mode 프로그램인 ls를 실행하면, ls는 커널에게 요청을 하게되고, 그 때 사용되는 게 syscall이다.

그래서 커널 취약점 대부분은 user program → syscall → kernel code → bug trigger → kernel memory corruption 이런 형태로 접근한다.

그래서 프로그램이 어떤 syscall을 호출하는지 알아야하는데, 이 때 strace라는 도구를 사용하면 좋다.

![image4](/assets/img/kernel1/image4.png)

strace의 출력을 처음 보면 어지러운데,

현재 strace ls 출력은 크게 3가지로 나누어서 보면 된다.

프로그램을 실행하기 위한 준비 과정, ls가 실제로 디렉토리를 읽는 부분, 결과를 터미널에 출력하는 부분이다.

ls의 목적은 현재 디렉토리의 파일 목록을 읽어서 출력하는 것이기 때문에, 필요한 커널 작업은 대략 이렇게 된다.

현재 디렉토리를 연다. → 디렉터리 항목을 읽는다. → 결과를 화면에 쓴다.

이걸 염두해두고 진행해보자.

strace는 기본적으로 syscall 호출을
syscall_name(arg1, arg2, ...) = return_value

이런 형식으로 보여주는데, 그럼 봐야할 부분이 보인다.

![image5](/assets/img/kernel1/image5.png)

여기서 볼 수 있는 부분이

“.” , O_DIRECTORY, = 3 인데,

저 줄을 해석해보면 현재 디렉토리를 열었다는 게 된다.

openat(AT_FDCWD, "/lib/x86_64-linux-gnu/libc.so.6", O_RDONLY|O_CLOEXEC) = 3

이런 줄도 있는데, 이건 대상이 libc.so.6 이기 때문에 ls가 실행되기 위해 필요한 라이브러리를 로딩하는 과정으로 볼 수 있다.

끝의 3은 fd(file descriptor) 3을 의미하는데, 유저 프로그램이 커널 안의 열린 파일/디렉토리를 가리키기 위해 쓰는 숫자 핸들이다.

앞으로 해당 디렉터리는 3으로 부르기로 지정하는 것이다.

기본 fd는 0(stdion), 1(stdout), 2(stderr)로 정해져있다.

그래서 프로그램이 새 파일이나 디렉토리를 열면 보통 가장 작은 빈 번호인 3부터 받는다.

유저 프로그램은 fd 같은 숫자 핸들을 통해 커널에게 해당 객체로 작업해달라고 요청한다.

![image6](/assets/img/kernel1/image6.png)

다음으로 볼 부분은 getdents64(3, ...) 이다.

![image7](/assets/img/kernel1/image7.png)

man 2 getdents64로 해당 syscall에 대한 설명을 보면,

getdents64는 열린 디렉터리 fd에서 디렉터리 엔트리들을 읽어오는 syscall이다.

문서에 따르면 getdents 계열 syscall은 열린 file descriptor fd가 가리키는 디렉터리에서 여러 개의 linux_dirent 구조체를 읽어, dirp가 가리키는 버퍼에 저장한다.

위에서 openat(".", O_DIRECTORY) = 3 으로 현재 디렉터리를 fd 3으로 열었기 때문에, getdents64(3, ...)은 fd 3이 가리키는 현재 디렉터리에서 파일/디렉터리 목록을 읽어오라는 의미가 된다.

첫 번째 줄을 보면,

getdents64(3, 0x63ffac9a8ce0 /* 39 entries */, 32768) = 1200 은

fd 3이 가리키는 디렉터리에서 디렉터리 엔트리들을 읽어서, 0x63ffac9a8ce0 주소의 유저 버퍼에 저장했다는 뜻이다.

여기서 32768은 유저 프로그램이 넘긴 버퍼 크기이고, 반환값 1200은 커널이 실제로 채워서 반환한 디렉터리 엔트리 데이터의 바이트 수이다.

두 번째 줄은,

getdents64(3, 0x63ffac9a8ce0 /* 0 entries */, 32768) = 0

더 이상 읽을 디렉터리 엔트리가 없다는 뜻이다. 파일 read에서 EOF가 0으로 표현되는 것처럼, getdents64도 더 이상 읽을 항목이 없으면 0을 반환한다.

마지막 close(3) = 0 은 fd 3을 닫았다는 걸 의미한다.

![image8](/assets/img/kernel1/image8.png)

이후에는 write(1, ...) syscall을 통해 ls의 출력 결과를 stdout에 쓰고, close(1), close(2) 이후 exit_group(0)으로 정상 종료된다.

strace에서 본 syscall은 커널 소스에서 SYSCALL_DEFINE 매크로로 정의되어 있다.

이제 strace에서 본 syscall이 커널 소스 어디에 구현되어 있는지 확인을 해보자.

![image9](/assets/img/kernel1/image9.png)

openat은 fs/open.c에 있고, getdents64는 fs/readdir.c에 있고, write는 fs/read_write.c에 있고, close는 fs/open.c에 있다.

즉 strace에서 보이는 openat/getdents64/write/close는 커널 내부의 syscall handler 함수로 연결된다.

open.c 파일의  1431번째 줄 근처에 openat syscall 정의가 있으므로, 해당 부분 주변 코드들을 확인해보자.

![image10](/assets/img/kernel1/image10.png)

openat syscall이 호출되면 커널은 fs/open.c의 SYSCALL_DEFINE4()로 들어온다.

실제 파일 열기 처리는 do_sys_open(dfd, filename, flags, mode)로 넘긴다.

do_sys_open()은 flags, mode를 open_how 구조체를 정리하고, do_sys_openat2로 넘긴다.

따라서 다음으로는 do_sys_openat2를 봐야한다.

![image11](/assets/img/kernel1/image11.png)

![image12](/assets/img/kernel1/image12.png)

보면 getname으로 유저가 넘긴 문자열 “.”을 커널 쪽으로 가져오고,

get_unused_fd_flags()로 현재 프로세스의 fd table에서 빈 fd 번호(=3)을 예약한다.

그리고 do_flip_open()을 통해 “.” 디렉터리를 열고 커널 내부의 struct file 객체를 만들고,

fd_install(fd, f)로 fd 3과 struct file 객체를 연결한다.

그리고 return fd로 유저 프로그램에게 3을 반환한다.

이게 우리가 확인한
openat(AT_FDCWD, ".", O_DIRECTORY) = 3

이 커널 내부에서 처리되는 흐름이다.

다음으로 getdents64가 fd 3을 어떻게 사용하는지 확인해보자.

![image13](/assets/img/kernel1/image13.png)

fdget_pos(fd)로 유저가 넘긴 fd 3으로 현재 디렉터리의 struct file을 찾고,

fd가 유효하지않으면 -EBADF로 bad file descriptor 에러를 반환한다.

iterate_dir로 f.file이 가리키는 디렉터리를 순회하면서 디렉터리 엔트리를 읽고, 읽은 엔트리는 callback인 filldir64를 통해 유저 버퍼에 채워진다.

![image14](/assets/img/kernel1/image14.png)

count = 유저가 넘긴 버퍼크기이고 strace에서는 32768이었다.

dirent = 결과를 받을 유저 공간 버퍼 주소

filldir64 = 디렉터리 엔트리를 하나씩 유저 버퍼에 채우는 callback 함수

그리고 error = count - buf.count;가

반환값과 연결되는데, 처음 count가 32768이었고, 디렉터리 엔트리를 채우면서 buf.count가 줄어든다.

그래서 count - buf.count는 실제로 유저 버퍼에 채운 바이트 수이다.
strace에서는 getdents64()=1200으로 보였으므로, 실제로 유저 버퍼에 1200바이트만큼 디렉터리 엔트리 데이터가 채워진 것이다.

이후 fdput_pos(f)로 file 참조를 정리하고 return error로 읽은 바이트 수 or 에러 값을 유저에게 반환한다.

정리하면, openat으로 fd 3과 struct file이 연결되고, getdents64는 fdget_pos(3)으로 그 struct file을 다시 찾아 디렉터리를 순회한 뒤 결과를 유저 버퍼에 채워 반환한다.

이후에 write()와 clase()가 진행되는데, 더 분석할 필요는 없을 것 같아 여기까지!

정리하면 ls는 디렉터리를 직접 읽고 화면에 직접 쓰는 것이 아니라, openat/getdents64/write 같은 syscall을 통해 커널에게 작업을 요청한다.
그리고 이 과정에서 fd는 유저 프로그램이 커널 내부의 struct file 객체를 참조하기 위한 숫자 핸들로 사용된다!

이상 strace로 ls를 보고, 커널 소스에서 실제로 어떻게 동작하는지를 확인해보았다.
